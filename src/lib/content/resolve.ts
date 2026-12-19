import type { z } from 'zod'

/** What a stored document is, before it has been checked against a schema. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

export type Issue = { path: (string | number)[]; message: string }

export type Resolved<T> = {
	data: T
	/**
	 * `stored`: the newest stored version. `earlier`: the newest one fails the schema, so an older
	 * stored version that fits it is served. `default`: the code's copy.
	 */
	source: 'stored' | 'earlier' | 'default'
	/** Why the newest stored version was passed over, if it was. */
	issues?: Issue[]
}

export const toIssues = (error: z.ZodError): Issue[] =>
	error.issues.map((i) => ({
		path: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)),
		message: i.message,
	}))

/** Check a stored document against its schema, for the admin. */
export function check(schema: z.ZodType, data: unknown): Issue[] {
	const parsed = schema.safeParse(data)
	return parsed.success ? [] : toIssues(parsed.error)
}

/**
 * Pick what to serve from stored versions of one document, newest first: the first that fits the
 * schema, or the code's default when none does.
 */
export function resolve<S extends z.ZodType>(
	schema: S,
	fallback: z.infer<S>,
	candidates: readonly unknown[]
): Resolved<z.infer<S>> {
	let issues: Issue[] | undefined
	for (const [i, candidate] of candidates.entries()) {
		const parsed = schema.safeParse(candidate)
		if (parsed.success)
			return { data: parsed.data, source: i === 0 ? 'stored' : 'earlier', issues }
		issues ??= toIssues(parsed.error)
	}
	return { data: fallback, source: 'default', issues }
}

/**
 * The published versions to fall back on, newest first, from a document's published and archived
 * revisions (newest first). It stops at the most recent unpublish, so a version the owner took
 * down never comes back.
 */
export function sinceUnpublished(revisions: readonly { status: string; data: unknown }[]) {
	const out: unknown[] = []
	for (const r of revisions) {
		if (r.status === 'archived') break
		if (r.status === 'published') out.push(r.data)
	}
	return out
}
