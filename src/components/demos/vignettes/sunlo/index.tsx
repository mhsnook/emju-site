import { useRef, useState } from 'react'

import type { Script } from '#/lib/vignette-script'

import { Phone } from '../phone'
import { VignetteStage } from '../stage'
import { checks, type Check } from './checks'
import { phrases, startingDeck } from './content'
import { Library, type CardState } from './library'
import { choices, ReviewCard } from './review-card'
import type { Score } from './review-sounds'

const byId = Object.fromEntries(phrases.map((p) => [p.id, p]))

export const showcaseScript: Script = [
	{ wait: 1200 },
	{ click: 'recommended-card tera-manis' },
	{ wait: 900 },
	{ typeInto: 'library-search', text: 'evening' },
	{ see: 'library-result sonja-rila' },
	{ wait: 500 },
	{ click: 'library-result sonja-rila library-bookmark' },
	{ see: 'sunlo-review-card sonja-rila' },
	{ wait: 1200 },
	{ click: 'reveal-answer-button' },
	{ see: 'rating-good-button' },
	{ wait: 1300 },
	{ click: 'rating-good-button' },
	{ see: 'library-next' },
	{ wait: 1800 },
]

/** The library on one screen and the review on the other, sharing one deck. */
export function Showcase({ onCheck }: { onCheck?: (check: Check) => void }) {
	const [cards, setCards] = useState<Record<string, CardState>>(() =>
		Object.fromEntries(startingDeck.map((id) => [id, { inDeck: true }]))
	)
	const [queue, setQueue] = useState<string[]>(startingDeck)
	const [sent, setSent] = useState(0)
	const grading = useRef(new Map<string, ReturnType<typeof setTimeout>>())

	const add = (id: string) => {
		setCards((c) => ({ ...c, [id]: { inDeck: true } }))
		setQueue((q) => [id, ...q.filter((x) => x !== id)])
		setSent((n) => n + 1)
		onCheck?.(checks.cardInsert)
	}
	const remove = (id: string) => {
		clearTimeout(grading.current.get(id))
		grading.current.delete(id)
		setCards((c) => ({ ...c, [id]: { inDeck: false } }))
		setQueue((q) => q.filter((x) => x !== id))
	}
	const grade = (id: string, score: Score) => {
		const next = choices.find((c) => c.score === score)!.interval
		onCheck?.(checks.reviewInsert)
		clearTimeout(grading.current.get(id))
		// Long enough for the coin to land before the next card replaces this one.
		grading.current.set(
			id,
			setTimeout(() => {
				grading.current.delete(id)
				setCards((c) => (c[id]?.inDeck ? { ...c, [id]: { inDeck: true, next } } : c))
				setQueue((q) => q.filter((x) => x !== id))
			}, 700)
		)
	}

	const current = queue[0] ? byId[queue[0]] : undefined
	const label = 'font-ui text-base-content/60 mb-3 text-sm'

	return (
		<div className="grid items-center gap-y-6 md:grid-cols-[minmax(0,1fr)_4rem_22rem]">
			<div className="flex h-full flex-col">
				<p className={label}>Library</p>
				<div className="h-[24rem] md:h-[34rem]">
					<Library cards={cards} onAdd={add} onRemove={remove} />
				</div>
			</div>

			<div aria-hidden className="relative hidden h-px self-center md:block">
				<span className="bg-base-content/25 absolute inset-0" />
				{sent > 0 && (
					<span
						key={sent}
						className="bg-sl-primary animate-vignette-travel absolute top-1/2 left-0 size-2.5 -translate-y-1/2 rounded-full"
					/>
				)}
			</div>

			<div className="flex h-full flex-col items-center md:items-stretch">
				<p className={`${label} w-full max-w-[22rem]`}>
					Review · <span data-testid="sunlo-due">{queue.length}</span> due
				</p>
				<Phone>
					{current ? (
						<ReviewCard
							key={current.id}
							phrase={current}
							onGrade={(score) => grade(current.id, score)}
						/>
					) : (
						<p className="text-sl-muted-foreground flex h-full items-center justify-center text-center">
							All done for today.
						</p>
					)}
				</Phone>
			</div>
		</div>
	)
}

export function SunloShowcase() {
	return (
		<VignetteStage script={showcaseScript} className="mx-auto w-full max-w-5xl">
			<Showcase />
		</VignetteStage>
	)
}
