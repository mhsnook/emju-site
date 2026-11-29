// Upstream: mhsnook/sunlo src/components/browse-search-overlay.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/review/select-phrases-to-add-to-review.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/components/cards/tap-to-select.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/routes/themes.index.lazy.tsx @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
import { Bookmark, Brain, CheckCircle, Search, Sparkles, TrendingUp, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'

import { lang, phrases, recommended, type Phrase } from './content'
import {
	badge,
	badgeDefault,
	badgeLang,
	badgeOutline,
	button,
	cx,
	flashcard,
	ghost,
	iconSize,
	soft,
} from './ui'

export type CardState = { inDeck: boolean; next?: string }

type Props = {
	cards: Record<string, CardState>
	onAdd: (id: string) => void
	onRemove: (id: string) => void
}

const byId = Object.fromEntries(phrases.map((p) => [p.id, p]))

/** Sunlo's library search, and its picks for the deck while the search box is empty. */
export function Library({ cards, onAdd, onRemove }: Props) {
	const [query, setQuery] = useState('')
	const q = query.trim().toLowerCase()
	const results = q
		? phrases.filter((p) => `${p.text} ${p.translation}`.toLowerCase().includes(q))
		: []
	const toggle = (id: string) => (cards[id]?.inDeck ? onRemove(id) : onAdd(id))
	const picked = [...recommended.popular, ...recommended.newest].filter(
		(id) => cards[id]?.inDeck
	).length
	const sections = [
		{ ids: recommended.popular, Icon: TrendingUp, description: 'Popular among all learners' },
		{ ids: recommended.newest, Icon: Brain, description: 'Newly added' },
	]

	return (
		<div
			data-testid="sunlo-library"
			className="bg-sl-card text-sl-neutral-900 border-sl-border flex h-full flex-col overflow-hidden rounded-xl border shadow-lg"
		>
			<search className="p-3">
				<div className="bg-sl-muted/50 border-sl-border flex items-center gap-3 rounded-2xl border px-3 py-2 inset-shadow-sm">
					<Search className="text-sl-muted-foreground size-5 shrink-0" />
					<input
						data-testid="library-search"
						aria-label="Search phrases"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="Search phrases, playlists, requests..."
						className="placeholder:text-sl-muted-foreground min-w-0 flex-1 bg-transparent text-base outline-none"
					/>
					{query && (
						<button
							type="button"
							aria-label="Clear search"
							onClick={() => setQuery('')}
							className="text-sl-muted-foreground hover:text-sl-foreground cursor-pointer"
						>
							<X className="size-4" />
						</button>
					)}
				</div>
			</search>

			<div className="border-sl-border min-h-0 flex-1 overflow-y-auto border-t">
				{q ? (
					results.length ? (
						results.map((p) => (
							<Result
								key={p.id}
								phrase={p}
								state={cards[p.id]}
								onToggle={() => toggle(p.id)}
							/>
						))
					) : (
						<div className="text-sl-muted-foreground px-4 py-8 text-center text-sm">
							No results for “{query}”
						</div>
					)
				) : (
					<div className="@container px-3 py-3">
						<p className="flex items-center gap-2 text-lg font-semibold">
							<Sparkles className="h-5 w-5 text-purple-500" />
							Recommended for you ({picked} selected)
						</p>
						{sections.map(({ ids, Icon, description }) => (
							<div key={description}>
								<p className="my-3 text-base">
									<Icon className="inline size-5" /> {description}
								</p>
								<div className="grid gap-3 @md:grid-cols-2">
									{ids.map((id) => (
										<TapCardToSelect
											key={id}
											phrase={byId[id]}
											isSelected={!!cards[id]?.inDeck}
											onToggle={() => toggle(id)}
										/>
									))}
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	)
}

function TapCardToSelect({
	phrase,
	isSelected,
	onToggle,
}: {
	phrase: Phrase
	isSelected: boolean
	onToggle: () => void
}) {
	return (
		<button
			type="button"
			data-testid="recommended-card"
			data-key={phrase.id}
			aria-pressed={isSelected}
			onClick={onToggle}
			className={cx(
				flashcard,
				'cursor-pointer text-start transition-all',
				isSelected ? 'bg-sl-primary-50!' : 'hover:bg-sl-neutral-100'
			)}
		>
			<div className="flex flex-col space-y-1.5 p-3 pb-0">
				<span className="block text-base leading-none font-semibold tracking-tight">
					{phrase.text}
				</span>
				<span className="text-sl-muted-foreground block text-sm">{phrase.translation}</span>
			</div>
			<div className="flex items-center justify-end p-3 pt-2">
				<span className={cx(badge, isSelected ? badgeDefault : badgeOutline, 'font-normal')}>
					{isSelected ? (
						<>
							<CheckCircle className="me-1 h-3 w-3" />
							Selected
						</>
					) : (
						'Tap to select'
					)}
				</span>
			</div>
		</button>
	)
}

function Result({
	phrase,
	state,
	onToggle,
}: {
	phrase: Phrase
	state?: CardState
	onToggle: () => void
}) {
	const saved = !!state?.inDeck
	return (
		<div
			data-testid="library-result"
			data-key={phrase.id}
			className="hover:bg-sl-neutral-100 flex items-center gap-3 px-4 py-2.5 transition-colors"
		>
			<span style={{ '--hue': lang.hue } as CSSProperties} className={cx(badge, badgeLang)}>
				{lang.code}
			</span>
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-medium">{phrase.text}</p>
				<p className="text-sl-muted-foreground truncate text-xs">
					{phrase.translation}
					{state?.next && (
						<span data-testid="library-next" className="text-sl-primary-foresoft">
							{' '}
							· next review in {state.next}
						</span>
					)}
				</p>
			</div>
			<button
				type="button"
				data-testid="library-bookmark"
				aria-pressed={saved}
				aria-label={saved ? 'Remove from deck' : 'Add to deck'}
				onClick={onToggle}
				className={cx(button, iconSize, saved ? soft : ghost)}
			>
				<Bookmark
					className={saved ? 'text-sl-primary fill-current/50' : 'text-sl-muted-foreground'}
				/>
			</button>
		</div>
	)
}
