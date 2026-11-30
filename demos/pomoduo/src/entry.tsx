import { frame } from '@emju/demo-kit/frame'
import { SessionPage } from '@upstream/src/client/SessionPage'
import { MEMBER_COOKIE } from '@upstream/src/shared/schema'
import { createRoot } from 'react-dom/client'

// oxlint-disable-next-line import/no-unassigned-import -- the app's stylesheet
import '@upstream/src/client/styles.css'

import type { Said } from './channel.ts'
import { channel, screenId } from './party-db-client.ts'

const SESSION = 'demo'
/** The room is in the same tab, so a request it has not answered by now never will be. */
const ROOM_TIMEOUT_MS = 5000
const waiting = new Map<string, (response: Response) => void>()

channel.addEventListener('message', (e: MessageEvent<Said>) => {
	if (e.data.t !== 'res' || e.data.to !== screenId) return
	const { status, body } = e.data
	waiting.get(e.data.id)?.(
		new Response(body === null ? null : JSON.stringify(body), {
			status,
			headers: { 'content-type': 'application/json' },
		})
	)
	waiting.delete(e.data.id)
})

// The session's endpoints go to the room; everything else gets the frame's 503.
frame.answer(async (request) => {
	const path = new URL(request.url).pathname
	if (!path.startsWith('/parties/session/')) return undefined
	const id = crypto.randomUUID()
	const body = request.method === 'GET' ? null : await request.json().catch(() => null)
	const answered = new Promise<Response>((done) => {
		waiting.set(id, done)
		setTimeout(() => {
			if (!waiting.delete(id)) return
			done(Response.json({ error: 'The session did not answer' }, { status: 504 }))
		}, ROOM_TIMEOUT_MS)
	})
	channel.postMessage({
		t: 'req',
		id,
		from: screenId,
		method: request.method,
		path,
		body,
		member: frame.cookies.get(MEMBER_COOKIE),
	} satisfies Said)
	return answered
})

createRoot(document.getElementById('root')!).render(<SessionPage sessionId={SESSION} />)
frame.location(`/s/${SESSION}`)
requestAnimationFrame(() => frame.ready())
