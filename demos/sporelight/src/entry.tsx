import { frame } from '@emju/demo-kit/frame'
import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router'
import { routeTree } from '@upstream/src/routeTree.gen.ts'

// oxlint-disable-next-line import/no-unassigned-import -- the app's stylesheet
import '@upstream/src/styles.css'
import { createRoot } from 'react-dom/client'

import { dataset } from './dataset.ts'
import { room } from './db.ts'
// oxlint-disable-next-line import/no-unassigned-import -- registers its answers with the frame
import './endpoints.ts'

room.load(dataset)
const history = createMemoryHistory({ initialEntries: [frame.path] })
const router = createRouter({ routeTree, history, defaultPreload: 'intent' })
router.subscribe('onResolved', () => frame.location(router.state.location.href))
const unsubscribe = router.subscribe('onRendered', () => {
	unsubscribe()
	requestAnimationFrame(() => frame.ready())
})
frame.on('navigate', (m) => void router.navigate({ to: m.to }))
frame.onInternalLink((href) => void router.navigate({ href }))

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
