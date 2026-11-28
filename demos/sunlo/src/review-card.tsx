import '@upstream/src/styles/globals.css'
import { Badge, LangBadge } from '@upstream/src/components/ui/badge'
import { Button } from '@upstream/src/components/ui/button'
import { CardContent } from '@upstream/src/components/ui/card'
import { CardlikeFlashcard } from '@upstream/src/components/ui/card-like'
import { Separator } from '@upstream/src/components/ui/separator'
import { playReviewSound } from '@upstream/src/lib/review-sounds'
import { cn } from '@upstream/src/lib/utils'
import { Lightbulb, MoreVertical } from 'lucide-react'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

type Score = 1 | 2 | 3 | 4

const choices: { score: Score; label: string; interval: string; cls: string; coin: string }[] = [
	{
		score: 1,
		label: 'Again',
		interval: '8 min',
		cls: 'rounded-l-2xl border-red-600! bg-red-600! text-white',
		coin: 'bg-red-600',
	},
	{
		score: 2,
		label: 'Hard',
		interval: '2 days',
		cls: 'border-gray-200! bg-gray-200! text-gray-700!',
		coin: 'bg-gray-200',
	},
	{
		score: 3,
		label: 'Good',
		interval: '5 days',
		cls: 'border-green-500! bg-green-500! text-white',
		coin: 'bg-green-500',
	},
	{
		score: 4,
		label: 'Easy',
		interval: '11 days',
		cls: 'rounded-r-2xl border-blue-500 bg-blue-500! text-white',
		coin: 'bg-blue-500',
	},
]

function ReviewCard() {
	const [revealed, setRevealed] = useState(false)
	const [coin, setCoin] = useState<{ score: Score; id: number }>()
	return (
		<div className="bg-background text-foreground flex min-h-svh flex-col gap-2 p-4">
			<CardlikeFlashcard className="flex w-full flex-1 flex-col">
				<CardContent className="relative flex flex-1 flex-col items-center justify-center gap-4">
					<Button
						variant="ghost"
						size="icon"
						aria-label="Open context menu"
						className="absolute end-4 top-4"
						disabled
					>
						<MoreVertical />
					</Button>
					<Badge variant="outline" className="absolute start-4 top-4 gap-1 text-xs">
						Recognition <Lightbulb className="size-3" />
					</Badge>
					<div className="pt-16 text-center text-2xl font-bold">
						&ldquo;selamat sonja&rdquo;
					</div>
					<Separator />
					<div
						className={`w-full space-y-3 transition-opacity ${revealed ? 'opacity-100' : 'opacity-0'}`}
					>
						<h3 className="text-muted-foreground text-center text-sm font-medium tracking-wide uppercase">
							Translations
						</h3>
						{['good evening', 'an evening greeting'].map((t) => (
							<div key={t} className="flex items-center justify-center gap-2">
								<LangBadge lang="eng" />
								<div className="text-lg">{t}</div>
							</div>
						))}
					</div>
				</CardContent>
			</CardlikeFlashcard>
			{revealed ? (
				<div className="grid w-full grid-cols-4">
					{choices.map((c) => (
						<div key={c.score} className="relative">
							{coin?.score === c.score && (
								<div
									key={coin.id}
									onAnimationEnd={() => setCoin(undefined)}
									className={cn(
										'animate-score-coin pointer-events-none absolute bottom-full left-1/2 size-5 rounded-full shadow-md',
										c.coin
									)}
								/>
							)}
							<Button
								data-testid={`rating-${c.label.toLowerCase()}-button`}
								className={cn('h-auto w-full flex-col gap-0 rounded-none py-2', c.cls)}
								onClick={() => {
									playReviewSound(c.score)
									setCoin({ score: c.score, id: Date.now() })
								}}
							>
								<span>{c.label}</span>
								<span className="text-xs font-normal opacity-80">{c.interval}</span>
							</Button>
						</div>
					))}
				</div>
			) : (
				<Button
					data-testid="reveal-answer-button"
					className="w-full"
					onClick={() => setRevealed(true)}
				>
					Show Translations
				</Button>
			)}
		</div>
	)
}

createRoot(document.getElementById('root')!).render(<ReviewCard />)
