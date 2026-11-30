import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Inbound contact submissions, stored in Cloudflare D1 (SQLite). We persist
 * every message so nothing is lost if the notification email fails to send.
 */
export const contactSubmissions = sqliteTable('contact_submissions', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	email: text('email').notNull(),
	company: text('company'),
	message: text('message').notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date()),
})

export type ContactSubmission = typeof contactSubmissions.$inferSelect
export type NewContactSubmission = typeof contactSubmissions.$inferInsert

const json = (name: string) => text(name, { mode: 'json' }).$type<unknown>().notNull()

/**
 * Site copy edited in the admin, one row per document and status: a document can have a draft
 * and a published version at once. The code in `src/content` is the default under all of it.
 */
export const contentDocuments = sqliteTable(
	'content_documents',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		collection: text('collection').notNull(),
		slug: text('slug').notNull(),
		status: text('status', { enum: ['draft', 'published', 'archived'] }).notNull(),
		data: json('data'),
		schemaVersion: integer('schema_version').notNull(),
		revisionId: text('revision_id').notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
		updatedBy: text('updated_by').notNull(),
	},
	(t) => [uniqueIndex('content_documents_key').on(t.collection, t.slug, t.status)]
)

/** Every version ever saved, published or archived. Append-only. */
export const contentRevisions = sqliteTable(
	'content_revisions',
	{
		id: text('id').primaryKey(),
		collection: text('collection').notNull(),
		slug: text('slug').notNull(),
		status: text('status', { enum: ['draft', 'published', 'archived'] }).notNull(),
		data: json('data'),
		schemaVersion: integer('schema_version').notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		createdBy: text('created_by').notNull(),
	},
	(t) => [index('content_revisions_doc').on(t.collection, t.slug, t.createdAt)]
)

export type ContentStatus = (typeof contentDocuments.$inferSelect)['status']
