import { createFileRoute, Link } from '@tanstack/react-router'

import { contentTypes, type Collection } from '#/lib/content/registry'
import { listDocuments, type DocSummary } from '#/server/content'

export const Route = createFileRoute('/admin/')({
	loader: () => listDocuments(),
	component: AdminIndex,
})

export function StatusBadges({ doc }: { doc: DocSummary }) {
	const broken = [doc.draft, doc.published].some((v) => v && v.issues.length)
	return (
		<span className="font-ui flex flex-wrap gap-1.5 text-xs" data-testid="doc-status">
			{doc.draft && <span className="badge badge-sm badge-warning">Draft</span>}
			{doc.published ? (
				<span className="badge badge-sm badge-success">Published</span>
			) : (
				<span className="badge badge-sm badge-ghost">Code copy</span>
			)}
			{broken && (
				<span className="badge badge-sm badge-error" data-testid="doc-mismatch">
					Doesn’t fit the schema
				</span>
			)}
			{doc.serving === 'earlier' && (
				<span className="badge badge-sm badge-outline">Site shows an earlier version</span>
			)}
		</span>
	)
}

function AdminIndex() {
	const { docs } = Route.useLoaderData()
	const collections = Object.keys(contentTypes) as Collection[]
	return (
		<div className="flex flex-col gap-8" data-testid="admin-index">
			{collections.map((c) => (
				<section key={c} className="flex flex-col gap-2">
					<h2 className="font-display text-2xl">{contentTypes[c].title}</h2>
					<ul className="bg-base-100 rounded-box divide-base-300 divide-y">
						{docs
							.filter((d) => d.collection === c)
							.map((d) => (
								<li key={d.slug}>
									<Link
										to="/admin/$collection/$slug"
										params={{ collection: c, slug: d.slug }}
										data-testid="admin-doc"
										data-key={`${c}/${d.slug}`}
										className="hover:bg-base-200 flex flex-wrap items-center justify-between gap-3 px-4 py-3"
									>
										<span className="font-ui font-medium">{d.label}</span>
										<StatusBadges doc={d} />
									</Link>
								</li>
							))}
					</ul>
				</section>
			))}
		</div>
	)
}
