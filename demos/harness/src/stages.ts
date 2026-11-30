/** The checkpoints of upstream's staged demo that the page shows, in order. */
export const stages = ['profile', 'dev-failing', 'production-failing', 'good-enough'] as const

export type Stage = (typeof stages)[number]

/** The route whose detail is open when a stage is shown. */
export const openRoute: Partial<Record<Stage, string>> = {
	'production-failing': '/:country/:city',
}
