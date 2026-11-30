// Upstream: mhsnook/sunlo src/components/ui/button.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/badge.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/card.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/ui/card-like.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874

/** Joins class names. Upstream uses tailwind-merge; these strings are written not to conflict. */
export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export const button =
	'border border-transparent shadow inline-flex items-center justify-center whitespace-nowrap font-medium ring-offset-sl-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sl-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer disabled:cursor-default transition-opacity [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0'
export const solid = 'bg-sl-primary-700 text-sl-paper hover:bg-sl-primary-800'
export const soft =
	'bg-sl-primary-100 text-sl-primary-700 hover:bg-sl-primary-50 hover:text-sl-primary-800'
export const ghost = 'text-sl-neutral-600 hover:bg-sl-neutral-50 hover:text-sl-neutral-700'
export const iconSize = 'size-8 rounded-xl shrink-0 aspect-square text-sm'

export const badge =
	'rounded inline-flex items-center border shadow-xs inset-shadow-xs px-2.5 py-0.5 text-xs gap-1.5 h-6 [&>svg]:h-4 [&>svg]:w-4'
export const badgeOutline = 'text-sl-primary-foresoft border-sl-neutral-200 bg-sl-neutral-50'
export const badgeDefault = 'border-transparent bg-sl-primary text-sl-paper'
export const badgeLang =
	'bg-sl-primary-200 text-sl-primary-950 border-sl-primary-200 w-fit items-end font-mono font-bold tracking-wider uppercase'

export const flashcard =
	'bg-sl-card text-sl-neutral-900 border-sl-primary rounded-sl border border-s-4 border-e-0 border-t-0 border-b-0 shadow-[7px_7px_12px_-3px_rgba(0,0,0,0.36)]'
