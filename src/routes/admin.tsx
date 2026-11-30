import { createFileRoute, Link, Outlet, useRouter } from '@tanstack/react-router'

import { whoAmI } from '#/server/admin-session'
import { setDraftPreview } from '#/server/content'

export const Route = createFileRoute('/admin')({
	ssr: false,
	staticData: { bareLayout: true },
	head: () => ({
		meta: [{ title: 'Content admin — EMJU' }, { name: 'robots', content: 'noindex' }],
	}),
	loader: () => whoAmI(),
	component: AdminLayout,
})

function AdminLayout() {
	const { admin, drafts } = Route.useLoaderData()
	const router = useRouter()

	if (!admin) {
		return (
			<div className="mx-auto max-w-xl px-5 py-24" data-testid="admin-signed-out">
				<h1 className="font-display text-4xl">Content admin</h1>
				<p className="mt-4">
					This page needs a Cloudflare Access sign-in, which this address does not have. Open
					the admin at its own hostname.
				</p>
			</div>
		)
	}

	const toggle = async () => {
		await setDraftPreview({ data: { on: !drafts } })
		await router.invalidate()
	}

	return (
		<div className="bg-base-200 min-h-screen" data-testid="admin">
			<header className="bg-base-100 border-base-300 border-b">
				<div className="font-ui mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-5 py-3">
					<Link id="admin-home" to="/admin" className="font-display text-2xl">
						Content admin
					</Link>
					<span className="text-base-content/60 text-sm" data-testid="admin-email">
						{admin.email}
					</span>
					<button
						type="button"
						aria-pressed={drafts}
						onClick={toggle}
						data-testid="admin-preview-toggle"
						className={`btn btn-sm ml-auto ${drafts ? 'btn-warning' : 'btn-ghost'}`}
					>
						{drafts ? 'Showing my drafts on the site' : 'Show my drafts on the site'}
					</button>
				</div>
			</header>
			<main className="mx-auto max-w-5xl px-5 py-8">
				<Outlet />
			</main>
		</div>
	)
}
