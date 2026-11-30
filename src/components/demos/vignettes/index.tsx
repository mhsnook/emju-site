import type { ComponentType } from 'react'

import type { DemoCopy } from '#/content/demos'

import { RsvpReading } from './rsvp'
import { ScenetestRunner } from './scenetest'
import { SunloShowcase } from './sunlo'

/**
 * Scripted panels for the apps that are hard to run live: copies of a few of the app's own
 * components, cut down, playing a script. Keyed by app, then by view, counting from 1. A view
 * with no vignette falls back to the illustration.
 */
const vignettes: Partial<Record<DemoCopy['id'], Record<number, ComponentType>>> = {
	sunlo: { 1: SunloShowcase },
	scenetest: { 1: ScenetestRunner },
	'rsvp-reader': { 1: RsvpReading },
}

export const vignetteFor = (id: DemoCopy['id'], view: number) => vignettes[id]?.[view]

export function Vignette({ id, view }: { id: DemoCopy['id']; view: number }) {
	const Panel = vignetteFor(id, view)
	if (!Panel) return null
	return (
		<div
			data-testid="demo-vignette"
			data-key={id}
			className="bg-base-200 flex min-h-[400px] flex-col justify-center px-4 py-8 sm:px-8"
		>
			<Panel />
		</div>
	)
}
