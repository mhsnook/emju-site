// The session room, in this tab. The rules are upstream's own: apply() from shared/clock, the request schemas from shared/schema.
// What is written here is only what the Durable Object does around them: keep rows, answer the endpoints, set a timer for the phase end.
import { apply, clockOf, freshClock, startsBreak, type Clock, type Command } from '@upstream/src/shared/clock'
import { CLOCK_ROW_ID, clockRowSchema, commandRequestSchema, memberSchema, memberUpdateSchema, voteSchema, type ClockRow, type Member } from '@upstream/src/shared/schema'

type Emit = (batch: { channel: string; seq: number; ready?: boolean; reset?: boolean; ops: { type: string; value: unknown }[] }) => void
const members = new Map<string, Member>()
let row: ClockRow | null = null
let emit: Emit | undefined
let seq = 0
let timer: ReturnType<typeof setTimeout> | undefined
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const push = (channel: string, type: string, value: unknown) => emit?.({ channel, seq: ++seq, ops: [{ type, value }] })
const votes = () => [...members.values()].filter((m) => m.here).map((m) => m.vote)

function settle(before: Clock, next: Clock, change: { actor: string; command: Command; commandId: string | null; stampedAt: number }) {
  const written = clockRowSchema.parse({ id: CLOCK_ROW_ID, ...next, revision: (row?.revision ?? 0) + 1, actor: change.actor, stampedAt: change.stampedAt, command: change.command.type, deltaMs: 'deltaMs' in change.command ? change.command.deltaMs : 0, commandId: change.commandId })
  push('clock', row ? 'update' : 'insert', written)
  row = written
  if (startsBreak(before, next, change.command)) {
    for (const m of members.values()) if (m.vote !== null) setMember({ ...m, vote: null })
    // the two scripted members vote a moment into the break
    setTimeout(() => scripted.forEach((s, i) => setTimeout(() => { const m = members.get(s.id); if (m) setMember({ ...m, vote: s.votes }) }, 900 * (i + 1))), 600)
  }
  clearTimeout(timer)
  if (next.endsAt !== null) timer = setTimeout(() => run('the clock', { type: 'rollover' }, null), Math.max(0, next.endsAt - Date.now()) + 20)
  return written
}
function run(actor: string, command: Command, commandId: string | null) {
  const now = Date.now(), before = row ? clockOf(row) : freshClock()
  const next = apply(before, command, now, votes())
  return next ? settle(before, next, { actor, command, commandId, stampedAt: now }) : null
}
function setMember(m: Member) { const known = members.has(m.id); const parsed = memberSchema.parse(m); members.set(m.id, parsed); push('members', known ? 'update' : 'insert', parsed) }
const scripted = [
  { id: 'scripted-1', name: 'Esha', intention: 'Fix the onboarding copy', votes: 'dance' as const },
  { id: 'scripted-2', name: 'Ravi', intention: 'Read two papers', votes: 'yap' as const },
]

export const room = {
  channels: ['clock', 'members', 'tracks'],
  connect(listener: Emit) {
    emit = listener
    if (!row) {
      const now = Date.now()
      for (const s of scripted) members.set(s.id, memberSchema.parse({ id: s.id, name: s.name, intention: s.intention, here: true, seenAt: now, vote: null, onCall: false, listening: false, muted: false, mic: null }))
      // a session that Esha started seven minutes ago
      const started = apply(freshClock(), { type: 'start' }, now - 7 * 60_000, votes())!
      row = clockRowSchema.parse({ id: CLOCK_ROW_ID, ...started, revision: 1, actor: 'Esha', stampedAt: now - 7 * 60_000, command: 'start', deltaMs: 0, commandId: null })
      if (started.endsAt !== null) timer = setTimeout(() => run('the clock', { type: 'rollover' }, null), started.endsAt - now + 20)
    }
    queueMicrotask(() => {
      listener({ channel: 'clock', seq: ++seq, ready: true, reset: true, ops: [{ type: 'insert', value: row }] })
      listener({ channel: 'members', seq: ++seq, ready: true, reset: true, ops: [...members.values()].map((value) => ({ type: 'insert', value })) })
      listener({ channel: 'tracks', seq: ++seq, ready: true, reset: true, ops: [] })
    })
  },
  async handle(method: string, pathname: string, body: unknown, memberId: string): Promise<Response | undefined> {
    const action = pathname.split('/').at(-1)
    if (!pathname.startsWith('/parties/session/')) return undefined
    if (method === 'GET' && action === 'time') return json({ serverAt: Date.now() })
    if (method === 'POST' && action === 'command') { const p = commandRequestSchema.safeParse(body); if (!p.success) return json({ error: p.error.message }, 400); return json({ serverAt: Date.now(), row: run(p.data.actor, p.data.command, p.data.id) }) }
    if (method === 'POST' && action === 'member') { const p = memberUpdateSchema.safeParse(body); if (!p.success) return json({ error: p.error.message }, 400)
      const known = members.get(p.data.id); setMember({ ...(known ?? { vote: null, onCall: false, listening: false, muted: false, mic: null }), id: p.data.id, name: p.data.name, intention: p.data.intention, here: true, seenAt: Date.now() } as Member); return new Response(null, { status: 204 }) }
    if (method === 'POST' && action === 'vote') { const p = voteSchema.safeParse(body); if (!p.success) return json({ error: p.error.message }, 400); const m = members.get(p.data.id); if (m) setMember({ ...m, vote: p.data.vote }); return new Response(null, { status: 204 }) }
    if (method === 'POST' && (action === 'voice' || action === 'track')) return new Response(null, { status: 204 })
    return undefined
  },
}
