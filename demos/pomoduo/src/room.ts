// The session's room, in a frame the page keeps open behind the members' screens. Its rules are
// upstream's own: apply() from shared/clock and the request schemas from shared/schema. What is
// written here is only what the Durable Object does around them: keep rows, answer the endpoints,
// set a timer for the phase end, and tell every screen what changed.
import { frame } from '@emju/demo-kit/frame'
import {
	apply,
	clockOf,
	freshClock,
	startsBreak,
	type Clock,
	type Command,
} from '@upstream/src/shared/clock'
import {
	CLOCK_ROW_ID,
	clockRowSchema,
	commandRequestSchema,
	memberSchema,
	memberUpdateSchema,
	trackSchema,
	voiceSchema,
	voteSchema,
	type ClockRow,
	type Member,
	type Track,
} from '@upstream/src/shared/schema'

import { channelFor, type Batch, type Said } from './channel.ts'

const channel = channelFor(frame.params.get('channel'))
const members = new Map<string, Member>()
const tracks = new Map<string, Track>()
let row: ClockRow | null = null
let seq = 0
let timer: ReturnType<typeof setTimeout> | undefined

const say = (said: Said) => channel.postMessage(said)
const push = (name: string, type: string, value: unknown) =>
	say({ t: 'batch', batch: { channel: name, seq: ++seq, ops: [{ type, value }] } })
const votes = () => [...members.values()].filter((m) => m.here).map((m) => m.vote)
const blank = (id: string): Member => ({
	id,
	name: '',
	intention: '',
	here: true,
	seenAt: Date.now(),
	vote: null,
	onCall: false,
	listening: false,
	muted: false,
	mic: null,
})

/** Ravi has no screen: he is in the session, and votes for a call a moment into each break. */
const ravi = { id: 'ravi', name: 'Ravi', intention: 'Read two papers', votes: 'yap' as const }

function setMember(m: Member) {
	const known = members.has(m.id)
	const parsed = memberSchema.parse(m)
	members.set(m.id, parsed)
	push('members', known ? 'update' : 'insert', parsed)
}

function settle(
	before: Clock,
	next: Clock,
	change: { actor: string; command: Command; commandId: string | null; stampedAt: number }
) {
	const written = clockRowSchema.parse({
		id: CLOCK_ROW_ID,
		...next,
		revision: (row?.revision ?? 0) + 1,
		actor: change.actor,
		stampedAt: change.stampedAt,
		command: change.command.type,
		deltaMs: 'deltaMs' in change.command ? change.command.deltaMs : 0,
		commandId: change.commandId,
	})
	push('clock', row ? 'update' : 'insert', written)
	row = written
	if (startsBreak(before, next, change.command)) {
		for (const m of members.values()) if (m.vote !== null) setMember({ ...m, vote: null })
		setTimeout(() => {
			const m = members.get(ravi.id)
			if (m) setMember({ ...m, vote: ravi.votes })
		}, 1500)
	}
	schedule(next)
	return written
}

function schedule(clock: Clock) {
	clearTimeout(timer)
	if (clock.endsAt !== null)
		timer = setTimeout(
			() => run('the clock', { type: 'rollover' }, null),
			Math.max(0, clock.endsAt - Date.now()) + 20
		)
}

function run(actor: string, command: Command, commandId: string | null) {
	const now = Date.now()
	const before = row ? clockOf(row) : freshClock()
	const next = apply(before, command, now, votes())
	return next ? settle(before, next, { actor, command, commandId, stampedAt: now }) : null
}

// A session Ravi started seven minutes ago.
{
	const now = Date.now()
	members.set(
		ravi.id,
		memberSchema.parse({ ...blank(ravi.id), name: ravi.name, intention: ravi.intention })
	)
	const started = apply(freshClock(), { type: 'start' }, now - 7 * 60_000, votes())!
	row = clockRowSchema.parse({
		id: CLOCK_ROW_ID,
		...started,
		revision: 1,
		actor: ravi.name,
		stampedAt: now - 7 * 60_000,
		command: 'start',
		deltaMs: 0,
		commandId: null,
	})
	schedule(started)
}

const ok = (status: number, body: unknown = null) => ({ status, body })
const invalid = (message: string) => ok(400, { error: message })

function handle(method: string, path: string, body: unknown): { status: number; body: unknown } {
	const action = path.split('/').at(-1)
	if (method === 'GET' && action === 'time') return ok(200, { serverAt: Date.now() })
	if (method === 'POST' && action === 'command') {
		const p = commandRequestSchema.safeParse(body)
		if (!p.success) return invalid(p.error.message)
		return ok(200, { serverAt: Date.now(), row: run(p.data.actor, p.data.command, p.data.id) })
	}
	if (method === 'POST' && action === 'member') {
		const p = memberUpdateSchema.safeParse(body)
		if (!p.success) return invalid(p.error.message)
		const known = members.get(p.data.id)
		if (!known || known.name !== p.data.name || known.intention !== p.data.intention)
			setMember({ ...(known ?? blank(p.data.id)), ...p.data, here: true, seenAt: Date.now() })
		return ok(204)
	}
	if (method === 'POST' && action === 'vote') {
		const p = voteSchema.safeParse(body)
		if (!p.success) return invalid(p.error.message)
		const known = members.get(p.data.id)
		if (known?.vote !== p.data.vote)
			setMember({ ...(known ?? blank(p.data.id)), vote: p.data.vote })
		return ok(204)
	}
	if (method === 'POST' && action === 'voice') {
		const p = voiceSchema.safeParse(body)
		if (!p.success) return invalid(p.error.message)
		setMember({ ...(members.get(p.data.id) ?? blank(p.data.id)), ...p.data })
		return ok(204)
	}
	if (method === 'POST' && action === 'track') {
		const p = trackSchema.safeParse(body)
		if (!p.success) return invalid(p.error.message)
		if (!tracks.has(p.data.id) && p.data.durationMs > 0) {
			tracks.set(p.data.id, p.data)
			push('tracks', 'insert', p.data)
		}
		return ok(204)
	}
	return ok(404, { error: 'Not found' })
}

function snapshot(to: string) {
	const all = (name: string, rows: unknown[]): Batch => ({
		channel: name,
		seq: ++seq,
		ready: true,
		reset: true,
		ops: rows.map((value) => ({ type: 'insert', value })),
	})
	say({ t: 'batch', to, batch: all('clock', row ? [row] : []) })
	say({ t: 'batch', to, batch: all('members', [...members.values()]) })
	say({ t: 'batch', to, batch: all('tracks', [...tracks.values()]) })
}

channel.addEventListener('message', (e: MessageEvent<Said>) => {
	const said = e.data
	if (said.t === 'hello') snapshot(said.from)
	else if (said.t === 'req') {
		let reply: { status: number; body: unknown }
		try {
			reply = handle(said.method, said.path, said.body)
		} catch (error) {
			reply = ok(500, { error: error instanceof Error ? error.message : String(error) })
		}
		say({ t: 'res', id: said.id, to: said.from, ...reply })
	}
})

frame.ready()
