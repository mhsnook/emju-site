import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import { and, desc, eq, inArray } from 'drizzle-orm'

import { pruneEmpty } from '../lib/content/form'
import { DRAFTS_COOKIE } from '../lib/content/preview'
import {
	contentTypes,
	hasSlug,
	isCollection,
	type Collection,
	type ContentOf,
} from '../lib/content/registry'
import {
	check,
	resolve,
	sinceUnpublished,
	type Issue,
	type Json,
	type Resolved,
} from '../lib/content/resolve'
import { getAdmin, requireAdmin } from './admin'
import { getDb } from './db'
import type { Db } from './db'
import { contentDocuments, contentRevisions, type ContentStatus } from './schema'

type Served<C extends Collection> = Record<string, Resolved<ContentOf<C>>>

/** How many earlier published versions to try when the newest no longer fits its schema. */
const EARLIER_LIMIT = 20

async function earlierPublished(db: Db, collection: Collection, slug: string) {
	const rows = await db
		.select({ status: contentRevisions.status, data: contentRevisions.data })
		.from(contentRevisions)
		.where(
			and(
				eq(contentRevisions.collection, collection),
				eq(contentRevisions.slug, slug),
				inArray(contentRevisions.status, ['published', 'archived'])
			)
		)
		.orderBy(desc(contentRevisions.createdAt))
		.limit(EARLIER_LIMIT)
	return sinceUnpublished(rows)
}

/** Each document of a collection as the site shows it: drafts first if asked, then published, then code. */
async function serve<C extends Collection>(collection: C, drafts: boolean): Promise<Served<C>> {
	const type = contentTypes[collection]
	const defaults = type.defaults as Record<string, ContentOf<C>>
	const db = getDb()
	const statuses: ContentStatus[] = drafts ? ['published', 'draft'] : ['published']
	const rows = db
		? await db
				.select()
				.from(contentDocuments)
				.where(
					and(
						eq(contentDocuments.collection, collection),
						inArray(contentDocuments.status, statuses)
					)
				)
		: []
	const out: Served<C> = {}
	for (const [slug, fallback] of Object.entries(defaults)) {
		const row = (status: ContentStatus) =>
			rows.find((r) => r.slug === slug && r.status === status)
		const published = row('published')
		const draft = drafts ? row('draft') : undefined
		const first = [draft?.data, published?.data].filter((d) => d !== undefined)
		let resolved = resolve(type.schema, fallback, first)
		if (resolved.source === 'default' && published && db) {
			const earlier = await earlierPublished(db, collection, slug)
			resolved = { ...resolve(type.schema, fallback, earlier), issues: resolved.issues }
			if (resolved.source === 'stored') resolved.source = 'earlier'
		}
		out[slug] = resolved as Resolved<ContentOf<C>>
	}
	return out
}

/**
 * Published content is kept per isolate for a minute, so a page view costs no D1 query most of
 * the time. A publish clears this isolate's copy at once; others pick it up within the minute.
 */
const CACHE_MS = 60_000
const cache = new Map<Collection, { at: number; value: Promise<Served<Collection>> }>()

function servePublished<C extends Collection>(collection: C): Promise<Served<C>> {
	const hit = cache.get(collection)
	if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as Promise<Served<C>>
	const value = serve(collection, false)
	cache.set(collection, { at: Date.now(), value })
	value.catch(() => cache.delete(collection))
	return value
}

/** Drafts are shown only to a signed-in admin who has asked for them. */
async function wantsDrafts() {
	return getCookie(DRAFTS_COOKIE) === '1' && (await getAdmin()) !== null
}

export type ContentResult<C extends Collection> = {
	docs: Record<string, ContentOf<C>>
	/** True when drafts are shown in place of published copy. */
	drafts: boolean
}

/** A collection's documents for the site, by slug, in the code's order. */
export const getContent = createServerFn({ method: 'GET' })
	.validator((data: { collection: Collection }) => {
		if (!isCollection(data?.collection)) throw new Error('Unknown collection.')
		return data
	})
	.handler(async ({ data }): Promise<ContentResult<Collection>> => {
		const drafts = await wantsDrafts()
		let served: Served<Collection>
		try {
			served = drafts
				? await serve(data.collection, true)
				: await servePublished(data.collection)
		} catch (err) {
			console.error('[content] Falling back to code defaults:', err)
			served = {}
		}
		const defaults = contentTypes[data.collection].defaults as Record<string, unknown>
		const docs = Object.fromEntries(
			Object.keys(defaults).map((slug) => [slug, served[slug]?.data ?? defaults[slug]])
		)
		return { docs: docs as Record<string, ContentOf<Collection>>, drafts }
	})

// —— Admin ————————————————————————————————————————————————————————————————

export type DocVersion = {
	data: Json
	schemaVersion: number
	updatedAt: string
	updatedBy: string
	issues: Issue[]
}

export type DocSummary = {
	collection: Collection
	slug: string
	label: string
	draft?: DocVersion
	published?: DocVersion
	archived?: DocVersion
	/** What the public site shows for it now. */
	serving: Resolved<unknown>['source']
}

function version(collection: Collection, row: typeof contentDocuments.$inferSelect): DocVersion {
	return {
		data: row.data as Json,
		schemaVersion: row.schemaVersion,
		updatedAt: row.updatedAt.toISOString(),
		updatedBy: row.updatedBy,
		issues: check(contentTypes[collection].schema, row.data),
	}
}

function requireDb() {
	const db = getDb()
	if (!db) throw new Error('D1 is not bound.')
	return db
}

async function summaries(collections: Collection[]): Promise<DocSummary[]> {
	const db = requireDb()
	const rows = await db
		.select()
		.from(contentDocuments)
		.where(inArray(contentDocuments.collection, collections))
	const out: DocSummary[] = []
	for (const collection of collections) {
		const type = contentTypes[collection]
		const served = await serve(collection, false)
		for (const [slug, fallback] of Object.entries(type.defaults)) {
			const of = (status: ContentStatus) => {
				const row = rows.find(
					(r) => r.collection === collection && r.slug === slug && r.status === status
				)
				return row && version(collection, row)
			}
			const shown = served[slug]
			out.push({
				collection,
				slug,
				label: (type.describe as (s: string, d: unknown) => string)(
					slug,
					shown?.data ?? fallback
				),
				draft: of('draft'),
				published: of('published'),
				archived: of('archived'),
				serving: shown?.source ?? 'default',
			})
		}
	}
	return out
}

export const listDocuments = createServerFn({ method: 'GET' }).handler(async () => {
	const admin = await requireAdmin()
	return { admin, docs: await summaries(Object.keys(contentTypes) as Collection[]) }
})

type DocKey = { collection: Collection; slug: string }

const validKey = (data: DocKey) => {
	if (!isCollection(data?.collection) || !hasSlug(data.collection, data.slug))
		throw new Error('Unknown document.')
	return data
}

export type RevisionSummary = {
	id: string
	status: ContentStatus
	schemaVersion: number
	createdAt: string
	createdBy: string
	fits: boolean
}

export const getDocument = createServerFn({ method: 'GET' })
	.validator(validKey)
	.handler(async ({ data: key }) => {
		const admin = await requireAdmin()
		const db = requireDb()
		const [summary] = (await summaries([key.collection])).filter((d) => d.slug === key.slug)
		const type = contentTypes[key.collection]
		const revisions = await db
			.select()
			.from(contentRevisions)
			.where(
				and(
					eq(contentRevisions.collection, key.collection),
					eq(contentRevisions.slug, key.slug)
				)
			)
			.orderBy(desc(contentRevisions.createdAt))
			.limit(50)
		return {
			admin,
			doc: summary,
			fallback: (type.defaults as Record<string, Json>)[key.slug],
			schemaVersion: type.version,
			revisions: revisions.map(
				(r): RevisionSummary => ({
					id: r.id,
					status: r.status,
					schemaVersion: r.schemaVersion,
					createdAt: r.createdAt.toISOString(),
					createdBy: r.createdBy,
					fits: check(type.schema, r.data).length === 0,
				})
			),
		}
	})

export type WriteResult = { ok: true } | { ok: false; issues: Issue[]; error?: string }

/**
 * Write one version of a document: its revision and the document row in one D1 batch, which runs
 * as a single transaction.
 */
async function write(
	key: DocKey,
	status: ContentStatus,
	data: unknown,
	by: string,
	alsoRemove: ContentStatus[] = []
) {
	const db = requireDb()
	const type = contentTypes[key.collection]
	const now = new Date()
	const revisionId = crypto.randomUUID()
	const row = {
		collection: key.collection,
		slug: key.slug,
		status,
		data,
		schemaVersion: type.version,
		revisionId,
		updatedAt: now,
		updatedBy: by,
	}
	const removals = alsoRemove.map((s) =>
		db
			.delete(contentDocuments)
			.where(
				and(
					eq(contentDocuments.collection, key.collection),
					eq(contentDocuments.slug, key.slug),
					eq(contentDocuments.status, s)
				)
			)
	)
	await db.batch([
		db.insert(contentRevisions).values({
			id: revisionId,
			collection: key.collection,
			slug: key.slug,
			status,
			data,
			schemaVersion: type.version,
			createdAt: now,
			createdBy: by,
		}),
		db
			.insert(contentDocuments)
			.values(row)
			.onConflictDoUpdate({
				target: [contentDocuments.collection, contentDocuments.slug, contentDocuments.status],
				set: {
					data,
					schemaVersion: type.version,
					revisionId,
					updatedAt: now,
					updatedBy: by,
				},
			}),
		...removals,
	])
	cache.delete(key.collection)
}

export const saveDraft = createServerFn({ method: 'POST' })
	.validator((data: DocKey & { data: unknown }) => validKey(data) && data)
	.handler(async ({ data: input }): Promise<WriteResult> => {
		const admin = await requireAdmin()
		const schema = contentTypes[input.collection].schema
		const data = pruneEmpty(input.data)
		const parsed = schema.safeParse(data)
		if (!parsed.success) return { ok: false, issues: check(schema, data) }
		await write(input, 'draft', parsed.data, admin.email)
		return { ok: true }
	})

async function current(key: DocKey, status: ContentStatus) {
	const [row] = await requireDb()
		.select()
		.from(contentDocuments)
		.where(
			and(
				eq(contentDocuments.collection, key.collection),
				eq(contentDocuments.slug, key.slug),
				eq(contentDocuments.status, status)
			)
		)
	return row
}

/** Publish the draft: it becomes what the site shows, and the draft is gone. */
export const publishDraft = createServerFn({ method: 'POST' })
	.validator(validKey)
	.handler(async ({ data: key }): Promise<WriteResult> => {
		const admin = await requireAdmin()
		const draft = await current(key, 'draft')
		if (!draft) return { ok: false, issues: [], error: 'There is no draft to publish.' }
		const issues = check(contentTypes[key.collection].schema, draft.data)
		if (issues.length) return { ok: false, issues }
		await write(key, 'published', draft.data, admin.email, ['draft'])
		return { ok: true }
	})

/** Take the published version down; the site shows the code's copy again. */
export const archivePublished = createServerFn({ method: 'POST' })
	.validator(validKey)
	.handler(async ({ data: key }): Promise<WriteResult> => {
		const admin = await requireAdmin()
		const published = await current(key, 'published')
		if (!published) return { ok: false, issues: [], error: 'Nothing is published.' }
		await write(key, 'archived', published.data, admin.email, ['published'])
		return { ok: true }
	})

/** Throw the draft away. Its revision stays in the history. */
export const discardDraft = createServerFn({ method: 'POST' })
	.validator(validKey)
	.handler(async ({ data: key }): Promise<WriteResult> => {
		await requireAdmin()
		await requireDb()
			.delete(contentDocuments)
			.where(
				and(
					eq(contentDocuments.collection, key.collection),
					eq(contentDocuments.slug, key.slug),
					eq(contentDocuments.status, 'draft')
				)
			)
		return { ok: true }
	})

/** Show drafts on the site, in this browser, until switched off. */
export const setDraftPreview = createServerFn({ method: 'POST' })
	.validator((data: { on: boolean }) => ({ on: data?.on === true }))
	.handler(async ({ data }) => {
		await requireAdmin()
		if (data.on)
			setCookie(DRAFTS_COOKIE, '1', {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: !import.meta.env.DEV,
				maxAge: 60 * 60 * 8,
			})
		else deleteCookie(DRAFTS_COOKIE, { path: '/' })
		return { on: data.on }
	})
