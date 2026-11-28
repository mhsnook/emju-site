import type { DemoConfig } from '@emju/demo-kit/config'
import { useEffect, useState } from 'react'

import { demosPage, type DemoCopy } from '#/content/demos'

import { demos } from '../../../demos/index.ts'
import { Illustration } from './illustrations'
import { LiveDemo } from './live-demo'
import { markColour } from './marks'
import { Vignette, vignetteFor } from './vignettes'

type Props = {
	copy: DemoCopy[]
	current: DemoCopy
	view: number
	onPick: (id: DemoCopy['id']) => void
	onView: (view: number) => void
}

const live = (id: string): DemoConfig | undefined =>
	id in demos ? demos[id as keyof typeof demos] : undefined

/** Wide enough to run an app at its own width without it turning to mush. */
const wideQuery = '(min-width: 768px)'

function useWide() {
	const [wide, setWide] = useState<boolean>()
	useEffect(() => {
		const query = window.matchMedia(wideQuery)
		const update = () => setWide(query.matches)
		update()
		query.addEventListener('change', update)
		return () => query.removeEventListener('change', update)
	}, [])
	return wide
}

export function DemoWindow({ copy, current, view, onPick, onView }: Props) {
	const [visits, setVisits] = useState(0)
	const [variant, setVariant] = useState<{ id: string; name: string }>()
	const wide = useWide()
	const demo = live(current.id)
	const views = current.views
	const shown = views[view - 1] ?? views[0]
	// Kept per app, so another app's address or notice never shows after a switch.
	const [heard, setHeard] = useState<{ id: string; location?: string; blocked?: boolean }>()
	const location = heard?.id === current.id ? heard.location : undefined
	const blocked = heard?.id === current.id && heard.blocked
	const hear = (id: string, news: { location?: string; blocked?: boolean }) =>
		setHeard((h) => ({ ...(h?.id === id ? h : {}), id, ...news }))

	const running = demo && wide
	const staged = !running && !!vignetteFor(current.id, views.indexOf(shown) + 1)
	// A live app's window fills the screen below the sticky header; the app takes the height left.
	const tall = !!demo && wide !== false
	return (
		<div
			id="demo-window"
			data-testid="demo-window"
			data-key={current.id}
			className={`rounded-box border-base-content/25 bg-base-100 shadow-base-content/15 scroll-mt-20 overflow-hidden border shadow-lg ${tall ? 'flex h-[calc(100svh-6rem)] min-h-[30rem] flex-col' : ''}`}
		>
			<div className="border-base-300 bg-base-200 border-b px-3 pt-2.5">
				<div
					role="group"
					aria-label="Demos"
					className="-mb-px flex items-end gap-0.5 overflow-x-auto overflow-y-hidden"
				>
					<span aria-hidden className="flex flex-none gap-1.5 pr-3 pb-3.5 pl-1">
						{[0, 1, 2].map((i) => (
							<span key={i} className="bg-base-content/25 size-2.5 rounded-full" />
						))}
					</span>
					{copy.map((d, i) => {
						const on = d.id === current.id
						return (
							<button
								key={d.id}
								type="button"
								data-testid="demo-tab"
								data-key={d.id}
								aria-pressed={on}
								onClick={() => onPick(d.id)}
								className={`font-ui flex min-h-10 flex-none cursor-pointer items-center gap-2 rounded-t-lg border border-b-0 px-4 py-2 text-sm ${on ? 'border-base-300 bg-base-100 text-base-content' : 'text-base-content/60 hover:text-base-content border-transparent'}`}
							>
								<span
									aria-hidden
									className="size-2.5 rounded-[3px]"
									style={{ background: markColour(i, 75) }}
								/>
								{d.name}
							</button>
						)
					})}
				</div>
			</div>

			<div className="border-base-300 bg-base-100 flex items-center gap-3 border-b px-4 py-2.5">
				<span
					data-testid="demo-address"
					className="font-ui bg-base-200 text-base-content/60 min-w-0 flex-1 truncate rounded-full px-3.5 py-1.5 text-sm"
				>
					{running ? (
						<>
							{current.host}
							<span className="text-base-content">{location}</span>
						</>
					) : (
						<span className="text-base-content">{current.name}</span>
					)}
				</span>
				{running &&
					current.variant &&
					demo.variants?.[current.variant.name] &&
					variant?.id !== current.id && (
						<button
							type="button"
							data-testid="demo-variant"
							onClick={() => setVariant({ id: current.id, name: current.variant!.name })}
							className="font-ui rounded-field border-base-300 hover:border-primary/60 text-base-content cursor-pointer border px-3 py-1 text-xs whitespace-nowrap"
						>
							{current.variant.label}
						</button>
					)}
				<span className="font-ui text-base-content/60 text-xs whitespace-nowrap">
					{blocked ? (
						<span data-testid="demo-blocked" className="text-base-content">
							{demosPage.needsRealApp}
						</span>
					) : running && current.variant && variant?.id === current.id ? (
						current.variant.on
					) : running ? (
						current.status
					) : staged ? (
						demosPage.vignette
					) : (
						demosPage.illustration
					)}
				</span>
			</div>

			<div aria-live="polite" className={tall ? 'flex min-h-0 flex-1 flex-col' : undefined}>
				{wide === undefined && demo ? (
					<div className="bg-base-200 flex-1" />
				) : running ? (
					<LiveDemo
						key={current.id}
						demo={demo}
						name={current.name}
						screenLabels={current.screens}
						variant={variant?.id === current.id ? variant.name : undefined}
						path={shown.path}
						visit={visits}
						onLocation={(href) => hear(demo.id, { location: href })}
						onBlocked={() => hear(demo.id, { blocked: true })}
					/>
				) : (
					<>
						{demo && (
							<p
								data-testid="demo-narrow"
								className="font-ui bg-base-200 text-base-content/70 px-5 py-3 text-sm"
							>
								{demosPage.narrow}
							</p>
						)}
						{staged ? (
							<Vignette
								key={`${current.id}:${views.indexOf(shown)}`}
								id={current.id}
								view={views.indexOf(shown) + 1}
							/>
						) : (
							<Illustration id={current.id} />
						)}
					</>
				)}
			</div>

			<div className="border-base-300 bg-base-100 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t px-5 py-4">
				<p
					data-testid="demo-caption"
					className="text-base-content m-0 flex-[1_1_320px] text-lg"
				>
					{shown.caption}
				</p>
				{views.length > 1 && (
					<div role="group" aria-label="Views of this demo" className="flex flex-wrap gap-1.5">
						{views.map((v, i) => {
							const on = v === shown
							return (
								<button
									key={v.label}
									type="button"
									data-testid="demo-view"
									data-key={String(i + 1)}
									aria-pressed={on}
									onClick={() => {
										setVisits((n) => n + 1)
										onView(i + 1)
									}}
									className={`font-ui rounded-field text-base-content flex min-h-11 cursor-pointer items-center gap-2 border px-3.5 py-2 text-sm font-medium ${on ? 'border-primary bg-primary/15' : 'border-base-300 hover:border-primary/60'}`}
								>
									<span className="text-base-content/40">{i + 1}</span>
									{v.label}
								</button>
							)
						})}
					</div>
				)}
			</div>
		</div>
	)
}
