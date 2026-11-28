// Upstream: mhsnook/sunlo src/components/review/review-single-card.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/routes/themes.index.lazy.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/card-like.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/button.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/badge.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
import { Lightbulb, MoreVertical } from 'lucide-react'
import { useState, type CSSProperties, type MouseEvent } from 'react'

import { playReviewSound, type Score } from './review-sounds'

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

const button =
	'border border-transparent shadow inline-flex items-center justify-center whitespace-nowrap font-medium ring-offset-sl-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sl-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer disabled:cursor-default transition-opacity [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0'
const solid = 'bg-sl-primary-700 text-sl-paper hover:bg-sl-primary-800'
const badge =
	'rounded inline-flex items-center border shadow-xs inset-shadow-xs px-2.5 py-0.5 text-xs gap-1.5 h-6 [&>svg]:h-4 [&>svg]:w-4'

const choices: { score: Score; label: string; interval: string; cls: string; coin: string }[] = [
	{
		score: 1,
		label: 'Again',
		interval: '8 min',
		cls: 'rounded-l-2xl border-red-600! bg-red-600! text-white hover:border-white! hover:bg-red-700!',
		coin: 'bg-red-600',
	},
	{
		score: 2,
		label: 'Hard',
		interval: '2 days',
		cls: 'border-gray-200! bg-gray-200! text-gray-700! hover:border-white! hover:bg-gray-300!',
		coin: 'bg-gray-200',
	},
	{
		score: 3,
		label: 'Good',
		interval: '5 days',
		cls: 'border-green-500! bg-green-500! text-white hover:border-white! hover:bg-green-600!',
		coin: 'bg-green-500',
	},
	{
		score: 4,
		label: 'Easy',
		interval: '11 days',
		cls: 'rounded-r-2xl border-blue-500 bg-blue-500! text-white hover:border-white! hover:bg-blue-600',
		coin: 'bg-blue-500',
	},
]

export type ReviewCardContent = {
	phrase: string
	translations: string[]
	/** The language code on each translation's badge, and the hue Sunlo gives it. */
	lang: { code: string; hue: number }
}

/** One flashcard mid-review: reveal the translations, then grade it. */
export function ReviewCard({ phrase, translations, lang }: ReviewCardContent) {
	const [revealed, setRevealed] = useState(false)
	const [coin, setCoin] = useState<{ score: Score; id: number }>()

	const grade = (score: Score) => (event: MouseEvent) => {
		// A scripted click is not trusted; only a visitor's own click makes a sound.
		if (event.isTrusted) playReviewSound(score)
		setCoin({ score, id: Date.now() })
	}

	return (
		<div data-testid="sunlo-review-card" className="flex h-full flex-col gap-2">
			<div className="bg-sl-card text-sl-neutral-900 border-sl-primary rounded-sl flex w-full flex-1 flex-col border border-s-4 border-e-0 border-t-0 border-b-0 shadow-[7px_7px_12px_-3px_rgba(0,0,0,0.36)]">
				<div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 pt-0">
					<span
						aria-hidden
						className={cx(
							button,
							'text-sl-neutral-600 absolute end-4 top-4 size-8 rounded-xl opacity-50 shadow'
						)}
					>
						<MoreVertical />
					</span>
					<span
						className={cx(
							badge,
							'text-sl-primary-foresoft border-sl-neutral-200 bg-sl-neutral-50 absolute start-4 top-4 gap-1'
						)}
					>
						Recognition <Lightbulb className="size-3" />
					</span>
					<div className="pt-16 text-center text-2xl font-bold">&ldquo;{phrase}&rdquo;</div>
					<div className="bg-sl-primary-300 h-px w-full shrink-0" />
					<div
						data-testid="sunlo-translations"
						aria-hidden={!revealed}
						className={cx(
							'w-full space-y-3 transition-opacity',
							revealed ? 'opacity-100' : 'opacity-0'
						)}
					>
						<h3 className="text-sl-muted-foreground text-center text-sm font-medium tracking-wide uppercase">
							Translations
						</h3>
						{translations.map((t) => (
							<div key={t} className="flex items-center justify-center gap-2">
								<span
									style={{ '--hue': lang.hue } as CSSProperties}
									className={cx(
										badge,
										'bg-sl-primary-200 text-sl-primary-950 border-sl-primary-200 w-fit items-end font-mono font-bold tracking-wider uppercase'
									)}
								>
									{lang.code}
								</span>
								<div className="text-lg">{t}</div>
							</div>
						))}
					</div>
				</div>
			</div>
			<div className="flex flex-col items-center pt-4 pb-1">
				{revealed ? (
					<div className="grid w-full grid-cols-4">
						{choices.map((c) => (
							<div key={c.score} className="relative">
								{coin?.score === c.score && (
									<div
										key={coin.id}
										data-testid="sunlo-score-coin"
										onAnimationEnd={() => setCoin(undefined)}
										className={cx(
											'animate-sl-score-coin pointer-events-none absolute bottom-full left-1/2 size-5 rounded-full shadow-md',
											c.coin
										)}
									/>
								)}
								<button
									type="button"
									data-testid={`rating-${c.label.toLowerCase()}-button`}
									onClick={grade(c.score)}
									className={cx(
										button,
										'h-auto w-full flex-col gap-0 rounded-none py-2',
										c.cls
									)}
								>
									<span>{c.label}</span>
									<span className="text-xs font-normal opacity-80">{c.interval}</span>
								</button>
							</div>
						))}
					</div>
				) : (
					<button
						type="button"
						data-testid="reveal-answer-button"
						onClick={() => setRevealed(true)}
						className={cx(button, solid, 'h-10 w-full gap-2 rounded-2xl px-5 py-2')}
					>
						Show Translations
					</button>
				)}
			</div>
		</div>
	)
}
