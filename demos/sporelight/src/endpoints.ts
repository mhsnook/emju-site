// The few server endpoints the demo answers in the tab, with upstream's own validation and the
// same write the server makes. Everything else still gets the frame's 503.
import { frame } from '@emju/demo-kit/frame'
import { displayNameSchema } from '@upstream/shared/schema.ts'

import { room } from './db.ts'

export const signedInId = 'demo-editor'

frame.answer(async (request) => {
	const path = new URL(request.url).pathname
	if (request.method === 'POST' && path === '/api/me/name') {
		const body = (await request.json().catch(() => null)) as { display_name?: unknown } | null
		const parsed = displayNameSchema.safeParse(body?.display_name)
		if (!parsed.success) {
			return Response.json(
				{ error: `display_name: ${parsed.error.issues[0].message}` },
				{ status: 400 }
			)
		}
		await room.transport.send([
			{
				channel: 'people',
				ops: [{ type: 'update', value: { id: signedInId, display_name: parsed.data } }],
			},
		])
		return Response.json({ ok: true })
	}
	return undefined
})
