import { frame } from '@emju/demo-kit/frame'

import devFailing from '../recording/dev-failing.json'
import goodEnough from '../recording/good-enough.json'
import productionFailing from '../recording/production-failing.json'
import profile from '../recording/profile.json'
import { openRoute, type Stage } from './stages.ts'

const recorded: Record<Stage, unknown> = {
	profile,
	'dev-failing': devFailing,
	'production-failing': productionFailing,
	'good-enough': goodEnough,
}
const pick = (name: string): Stage => (Object.hasOwn(recorded, name) ? (name as Stage) : 'profile')
let stage = pick(frame.path)

frame.answer((request) => {
	if (request.method !== 'GET' || new URL(request.url).pathname !== '/api/state') return undefined
	return new Response(JSON.stringify(recorded[stage]), {
		headers: { 'content-type': 'application/json' },
	})
})

// The dashboard refetches its state whenever its stream says something changed, so a new stage
// arrives the way a real run's progress does.
const streams = new Set<Recording>()
class Recording extends EventTarget {
	readonly url: string
	readyState = 1
	constructor(url: string | URL) {
		super()
		this.url = String(url)
		streams.add(this)
	}
	close() {
		streams.delete(this)
	}
}
window.EventSource = Recording as unknown as typeof EventSource

const row = (route: string) =>
	document.querySelector<HTMLTableRowElement>(`tr.route[data-route="${CSS.escape(route)}"]`)
const isOpen = (tr: HTMLTableRowElement) =>
	!!tr.nextElementSibling && !tr.nextElementSibling.matches('tr.route')

/**
 * Waits for the dashboard to draw what `ok` looks for, a frame at a time, for up to three
 * seconds, then runs `otherwise` if it never did.
 */
function when(
	ok: () => boolean,
	then: () => void,
	otherwise = () => {},
	until = Date.now() + 3000
) {
	if (ok()) then()
	else if (Date.now() < until) requestAnimationFrame(() => when(ok, then, otherwise, until))
	else otherwise()
}

function show(next: Stage) {
	stage = next
	for (const s of streams) s.dispatchEvent(new MessageEvent('change', { data: '{}' }))
	const route = openRoute[next]
	// The dashboard's own click handler opens the route; it redraws 120ms after a change.
	if (route)
		setTimeout(
			() =>
				when(
					() => !!row(route),
					() => !isOpen(row(route)!) && row(route)!.click()
				),
			200
		)
}

frame.on('navigate', (m) => show(pick(m.to)))

addEventListener('DOMContentLoaded', () => {
	const route = openRoute[stage]
	const shown = () => {
		frame.location('/')
		requestAnimationFrame(() => frame.ready())
	}
	// A slow first draw still shows the dashboard, just without the stage's route opened.
	when(
		() => !!document.querySelector('tr.route'),
		() => {
			if (route && row(route) && !isOpen(row(route)!)) row(route)!.click()
			shown()
		},
		shown
	)
})
