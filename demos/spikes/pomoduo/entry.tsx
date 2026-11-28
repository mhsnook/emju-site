import './jitless.ts'
import { createRoot } from 'react-dom/client'
import { SessionPage } from '@upstream/src/client/SessionPage'
import '@upstream/src/client/styles.css'
import { room } from './room.ts'

export const handle = room.handle

export function mount(el: Element, sessionId: string) {
	const root = createRoot(el)
	root.render(<SessionPage sessionId={sessionId} />)
	return { unmount: () => root.unmount() }
}
