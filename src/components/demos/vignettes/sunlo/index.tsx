import { Phone } from '../phone'
import type { Script } from '../script'
import { VignetteStage } from '../stage'
import { ReviewCard, type ReviewCardContent } from './review-card'

/** Placeholder content in a made-up language, as Sunlo's own showcase uses. */
const card: ReviewCardContent = {
	phrase: 'selamat sonja',
	translations: ['good evening', 'an evening greeting'],
	lang: { code: 'sun', hue: 95 },
}

const reviewScript: Script = [
	{ wait: 1200 },
	{ click: 'reveal-answer-button' },
	{ see: 'rating-good-button' },
	{ wait: 1400 },
	{ click: 'rating-good-button' },
	{ see: 'sunlo-score-coin' },
	{ wait: 900 },
]

export function SunloShowcase() {
	return (
		<VignetteStage script={reviewScript} className="flex justify-center">
			<Phone>
				<ReviewCard {...card} />
			</Phone>
		</VignetteStage>
	)
}
