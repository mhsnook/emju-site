import './jitless.ts'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createRouter, createMemoryHistory } from '@tanstack/react-router'
import { routeTree } from '@upstream/src/routeTree.gen.ts'
import '@upstream/src/styles.css'
import { room } from './shims/db.ts'
import { dataset as sample, check } from './dataset.ts'
import type { Dataset } from './memory-transport.ts'

export { sample, check }

export function mount(el: Element, opts: { path: string; dataset: Dataset; onLocation?: (href: string) => void }) {
	room.load(opts.dataset)
	const history = createMemoryHistory({ initialEntries: [opts.path] })
	const router = createRouter({ routeTree, history })
	router.subscribe('onResolved', () => opts.onLocation?.(router.state.location.href))
	const root = createRoot(el)
	root.render(<RouterProvider router={router} />)
	return {
		navigate: (to: string) => router.navigate({ to }),
		back: () => history.back(),
		update: (data: Dataset) => room.load(data),
		unmount: () => root.unmount(),
	}
}
