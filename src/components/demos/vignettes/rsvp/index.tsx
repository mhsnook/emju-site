import type { Script } from '#/lib/vignette-script'

import { VignetteStage } from '../stage'
import { Reader } from './reader'

const passage = `Most of reading is moving your eyes. A reader like this one holds them still: each word appears in the same place, lined up on the letter your eye lands on, so all that is left to do is read.

Some people settle at 300 words a minute; others are comfortable past 500. “Comfortable” is the word that matters. Over a few weeks the reader tries small changes, one at a time, and keeps a note of how each one went.

Punctuation slows it a little, the way a breath would. Long numbers, like 1,048,576, get extra time too.`

const script: Script = [
	{ wait: 1000 },
	{ click: 'rsvp-play' },
	{ wait: 7000 },
	{ click: 'rsvp-chunk 3' },
	{ wait: 5000 },
	{ click: 'rsvp-chunk 1' },
	{ wait: 3500 },
	{ click: 'rsvp-sentence 5' },
	{ wait: 900 },
	{ click: 'rsvp-play' },
	{ wait: 6000 },
	{ click: 'rsvp-play' },
	{ wait: 600 },
]

export function RsvpReading() {
	return (
		<VignetteStage
			script={script}
			className="rounded-box mx-auto w-full max-w-5xl overflow-hidden border border-slate-200 shadow-lg"
		>
			<Reader text={passage} name="How the reader reads.txt" />
		</VignetteStage>
	)
}
