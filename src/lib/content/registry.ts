import type { z } from 'zod'

import { demoCopy, demosPage } from '../../content/demos'
import { demoCopySchema, demosPageSchema } from './demos'

export type ContentType<S extends z.ZodType = z.ZodType> = {
	title: string
	/** What one document of this type is, in the admin's list. */
	describe: (slug: string, data: z.infer<S>) => string
	schema: S
	/** Raise when a change to the schema means stored documents may no longer fit it. */
	version: number
	/** The code's copy of each document, by slug, in the order the site shows them. */
	defaults: Record<string, z.infer<S>>
}

const define = <S extends z.ZodType>(type: ContentType<S>) => type

/** Every kind of document the admin can edit. A new schema here gets its own screens there. */
export const contentTypes = {
	'demos-page': define({
		title: 'Demos page',
		describe: () => 'The page around the demos',
		schema: demosPageSchema,
		version: 1,
		defaults: { page: demosPage },
	}),
	demo: define({
		title: 'Demo apps',
		describe: (_, d) => d.name,
		schema: demoCopySchema,
		version: 1,
		defaults: Object.fromEntries(demoCopy.map(({ id, ...copy }) => [id, copy])),
	}),
}

export type Collection = keyof typeof contentTypes
export type ContentOf<C extends Collection> = z.infer<(typeof contentTypes)[C]['schema']>

export const isCollection = (c: unknown): c is Collection =>
	typeof c === 'string' && Object.hasOwn(contentTypes, c)

export const hasSlug = (c: Collection, slug: unknown): slug is string =>
	typeof slug === 'string' && Object.hasOwn(contentTypes[c].defaults, slug)
