import { Form } from '@rjsf/daisyui'
import validator from '@rjsf/validator-ajv8'
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { formFor, pruneEmpty } from '#/lib/content/form'
import { contentTypes, hasSlug, isCollection } from '#/lib/content/registry'
import type { Issue, Json } from '#/lib/content/resolve'
import {
	archivePublished,
	discardDraft,
	getDocument,
	publishDraft,
	saveDraft,
	type WriteResult,
} from '#/server/content'

import { StatusBadges } from './admin.index'

export const Route = createFileRoute('/admin/$collection/$slug')({
	loader: ({ params }) => {
		if (!isCollection(params.collection) || !hasSlug(params.collection, params.slug))
			throw notFound()
		return getDocument({ data: { collection: params.collection, slug: params.slug } })
	},
	component: Editor,
})

/** Where on the site a document shows, for the preview link. */
function sitePath(collection: string, slug: string) {
	return collection === 'demo' ? `/demos?demo=${slug}` : '/demos'
}

function Issues({ title, issues }: { title: string; issues: Issue[] }) {
	if (!issues.length) return null
	return (
		<div role="alert" className="alert alert-error flex-col items-start" data-testid="doc-issues">
			<span className="font-ui font-semibold">{title}</span>
			<ul className="list-disc pl-5 text-sm">
				{issues.map((i) => (
					<li key={`${i.path.join('.')}:${i.message}`}>
						<code>{i.path.join('.') || '(whole document)'}</code>: {i.message}
					</li>
				))}
			</ul>
		</div>
	)
}

function Editor() {
	const { collection, slug } = Route.useParams() as {
		collection: keyof typeof contentTypes
		slug: string
	}
	const { doc, fallback, schemaVersion, revisions } = Route.useLoaderData()
	const router = useRouter()
	const type = contentTypes[collection]
	const form = useMemo(() => formFor(type.schema), [type])

	const saved = (doc.draft?.data ?? doc.published?.data ?? fallback) as Json
	const [data, setData] = useState<Json>(saved)
	// Discard and Unpublish change what is stored without touching the form, so the form follows
	// the stored version whenever it changes.
	const stored = `${doc.draft?.updatedAt}|${doc.published?.updatedAt}`
	const [shownFor, setShownFor] = useState(stored)
	if (shownFor !== stored) {
		setShownFor(stored)
		setData(saved)
	}
	const [result, setResult] = useState<WriteResult>()
	const [busy, setBusy] = useState(false)
	const dirty = JSON.stringify(data) !== JSON.stringify(saved)

	const act = async (run: () => Promise<WriteResult>) => {
		setBusy(true)
		try {
			const r = await run()
			setResult(r)
			if (r.ok) await router.invalidate()
		} finally {
			setBusy(false)
		}
	}
	const key = { collection, slug }

	return (
		<div className="flex flex-col gap-5" data-testid="admin-editor">
			<div className="flex flex-col gap-2">
				<Link to="/admin" className="font-ui link text-sm">
					All content
				</Link>
				<div className="flex flex-wrap items-center gap-3">
					<h1 className="font-display text-3xl">{doc.label}</h1>
					<StatusBadges doc={doc} />
				</div>
				<p className="text-base-content/60 text-sm">
					{type.title} · schema v{schemaVersion}
					{doc.draft &&
						` · draft saved by ${doc.draft.updatedBy}, ${new Date(doc.draft.updatedAt).toLocaleString()}`}
					{doc.published &&
						` · published by ${doc.published.updatedBy}, ${new Date(doc.published.updatedAt).toLocaleString()}`}
				</p>
			</div>

			<Issues
				title={`The saved draft doesn’t fit schema v${schemaVersion}. Fix the fields below and save.`}
				issues={doc.draft?.issues ?? []}
			/>
			<Issues
				title={`The published version doesn’t fit schema v${schemaVersion}. The site is showing ${doc.serving === 'earlier' ? 'an earlier published version' : 'the code’s copy'} instead.`}
				issues={doc.published?.issues ?? []}
			/>
			{result && !result.ok && (
				<Issues
					title={result.error ?? 'Not saved: some fields need fixing.'}
					issues={
						result.issues.length ? result.issues : [{ path: [], message: result.error ?? '' }]
					}
				/>
			)}
			{result?.ok && (
				<div role="status" className="alert alert-success" data-testid="doc-saved">
					Done.
				</div>
			)}

			<div className="font-ui flex flex-wrap gap-2" data-testid="doc-actions">
				<button
					type="button"
					className="btn btn-primary"
					disabled={busy || dirty || !doc.draft || (doc.draft?.issues.length ?? 0) > 0}
					title={dirty ? 'Save the draft first' : undefined}
					onClick={() => act(() => publishDraft({ data: key }))}
					data-testid="publish-button"
				>
					Publish draft
				</button>
				<a
					href={sitePath(collection, slug)}
					target="_blank"
					rel="noreferrer"
					className="btn btn-ghost"
					data-testid="preview-link"
				>
					See it on the site
				</a>
				{doc.draft && (
					<button
						type="button"
						className="btn btn-ghost"
						disabled={busy}
						onClick={() => act(() => discardDraft({ data: key }))}
						data-testid="discard-button"
					>
						Discard draft
					</button>
				)}
				{doc.published && (
					<button
						type="button"
						className="btn btn-ghost"
						disabled={busy}
						onClick={() => act(() => archivePublished({ data: key }))}
						data-testid="archive-button"
					>
						Unpublish (show the code’s copy)
					</button>
				)}
			</div>

			<Form
				schema={form.schema}
				uiSchema={form.ui}
				formData={data}
				validator={validator}
				onChange={(e) => setData(pruneEmpty(e.formData) as Json)}
				onSubmit={(e) => act(() => saveDraft({ data: { ...key, data: e.formData } }))}
				showErrorList="top"
				noHtml5Validate
				experimental_defaultFormStateBehavior={{ emptyObjectFields: 'skipEmptyDefaults' }}
			>
				<div className="font-ui flex gap-2 pt-4">
					<button
						type="submit"
						className="btn btn-primary"
						disabled={busy}
						data-testid="save-button"
					>
						Save draft
					</button>
					<button
						type="button"
						className="btn btn-ghost"
						disabled={busy || !dirty}
						onClick={() => setData(saved)}
					>
						Undo changes
					</button>
				</div>
			</Form>

			<section className="flex flex-col gap-2" data-testid="doc-history">
				<h2 className="font-display text-xl">History</h2>
				{revisions.length === 0 ? (
					<p className="text-base-content/60 text-sm">
						Nothing saved yet; the site shows the code’s copy.
					</p>
				) : (
					<ul className="bg-base-100 rounded-box divide-base-300 divide-y text-sm">
						{revisions.map((r) => (
							<li key={r.id} className="flex flex-wrap gap-3 px-4 py-2">
								<span className="font-ui w-20 font-medium">{r.status}</span>
								<span>{new Date(r.createdAt).toLocaleString()}</span>
								<span className="text-base-content/60">{r.createdBy}</span>
								<span className="text-base-content/60">schema v{r.schemaVersion}</span>
								{!r.fits && <span className="badge badge-sm badge-error">doesn’t fit</span>}
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	)
}
