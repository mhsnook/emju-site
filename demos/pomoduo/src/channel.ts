/**
 * What the members' screens and the room say to each other. They are separate frames of one
 * page, so they talk over a BroadcastChannel the page names for this visit.
 */
export type Batch = {
	channel: string
	seq: number
	ready?: boolean
	reset?: boolean
	ops: { type: string; value: unknown }[]
}

export type Said =
	/** A screen arrived and wants everything so far. */
	| { t: 'hello'; from: string }
	/** A screen calls one of the session's endpoints, as its member. */
	| {
			t: 'req'
			id: string
			from: string
			method: string
			path: string
			body: unknown
			member?: string
	  }
	/** The room's changes, for every screen, or for one that just said hello. */
	| { t: 'batch'; to?: string; batch: Batch }
	| { t: 'res'; id: string; to: string; status: number; body: unknown }

export const channelFor = (name: string | null) =>
	new BroadcastChannel(`pomoduo-demo:${name ?? 'default'}`)
