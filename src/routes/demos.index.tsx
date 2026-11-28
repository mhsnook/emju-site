import { frameUrl } from '@emju/demo-kit/host'
import { createFileRoute, Link, useLocation, useNavigate } from '@tanstack/react-router'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { useEffect, useEffectEvent } from 'react'

import { DemoWindow } from '#/components/demos/demo-window'
import { markColour } from '#/components/demos/marks'
import { demoCopy, demosPage, type DemoCopy } from '#/content/demos'
import { demoAddress } from '#/lib/demo-address'

import { demos } from '../../demos/index.ts'

type Search = { demo?: DemoCopy['id']; view?: number }

const ids = demoCopy.map((d) => d.id)

export const Route = createFileRoute('/demos/')({
	validateSearch: (s: Record<string, unknown>): Search => ({
		demo: demoCopy.some((d) => d.id === s.demo) ? (s.demo as DemoCopy['id']) : undefined,
		view: Number.isInteger(s.view) && (s.view as number) > 1 ? (s.view as number) : undefined,
	}),
	head: () => ({
		meta: [
			{ title: `${demosPage.title} — EMJU` },
			{ name: 'description', content: demosPage.description },
		],
	}),
	component: Demos,
})

function reveal() {
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	document.getElementById('demo-window')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
}

function Demos() {
	const search = Route.useSearch()
	const navigate = useNavigate({ from: Route.fullPath })
	const current = demoCopy.find((d) => d.id === search.demo) ?? demoCopy[0]
	const view = Math.min(search.view ?? 1, current.views.length)
	const pick = (id: DemoCopy['id']) =>
		navigate({ search: { demo: id }, resetScroll: false, replace: true })
	const live = current.id in demos
	const hash = useLocation({ select: (l) => l.hash })

	// A link that names an app opens the page at that app: `?demo=` as it is, or `#pomoduo-2`
	// rewritten to it.
	const land = useEffectEvent(() => {
		const fromHash = search.demo ? {} : demoAddress(hash, ids)
		if (fromHash.demo) navigate({ search: fromHash, hash: '', replace: true, resetScroll: false })
		if (search.demo || fromHash.demo) reveal()
	})
	useEffect(() => land(), [])

	return (
		<div data-testid="demos-page">
			<section className="mx-auto flex max-w-5xl flex-col gap-6 px-5 pt-20 pb-14">
				<p className="font-ui text-neutral text-sm font-medium tracking-widest uppercase">
					{demosPage.eyebrow}
				</p>
				<p
					role="group"
					aria-label="Pick a demo"
					data-testid="demo-picker"
					className="font-display text-base-content m-0 max-w-[26ch] text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.3] text-pretty"
				>
					{demosPage.sentenceStart}
					{demoCopy.map((d, i) => {
						const on = d.id === current.id
						return (
							<span key={d.id}>
								<button
									type="button"
									data-testid="demo-word"
									data-key={d.id}
									aria-pressed={on}
									aria-controls="demo-window"
									onClick={() => {
										pick(d.id)
										reveal()
									}}
									className={`text-base-content m-0 cursor-pointer border-0 bg-transparent bg-no-repeat px-[0.08em] py-0 decoration-2 underline-offset-[0.18em] transition-[background-size] duration-200 [font:inherit] ${on ? 'underline' : ''}`}
									style={{
										backgroundImage: `linear-gradient(${markColour(i, on ? 75 : 38)}, ${markColour(i, on ? 75 : 38)})`,
										backgroundPosition: '0 88%',
										backgroundSize: `100% ${on ? '80%' : '38%'}`,
									}}
								>
									{d.word}
								</button>
								{d.after}
							</span>
						)
					})}
				</p>
				<p className="text-base-content/60 m-0 text-lg">{demosPage.prompt}</p>
			</section>

			<section aria-label="Demo" className="mx-auto max-w-7xl px-5 pb-16">
				<DemoWindow
					copy={demoCopy}
					current={current}
					view={view}
					onPick={pick}
					onView={(v) =>
						navigate({
							search: { demo: search.demo, view: v > 1 ? v : undefined },
							resetScroll: false,
							replace: true,
						})
					}
				/>
			</section>

			<section
				data-testid="demo-details"
				className="mx-auto flex max-w-5xl flex-wrap gap-10 px-5 pb-8"
			>
				<div className="flex min-w-0 flex-[1_1_220px] flex-col gap-3">
					<p className="font-ui text-neutral m-0 text-sm font-medium tracking-widest uppercase">
						{demosPage.shows}
					</p>
					<div className="text-base-content flex flex-col gap-1.5 text-lg">
						{current.shows.map((label, i) => (
							<span key={label}>
								<span
									className="px-0.5"
									style={{
										background: `linear-gradient(transparent 55%, ${markColour(i, 38)} 55%, ${markColour(i, 38)} 92%, transparent 92%)`,
									}}
								>
									{label}
								</span>
							</span>
						))}
					</div>
				</div>
				<div className="flex min-w-0 flex-[2_1_360px] flex-col gap-3">
					<p className="font-ui text-neutral m-0 text-sm font-medium tracking-widest uppercase">
						{demosPage.about} {current.name}
					</p>
					<p className="text-base-content m-0 text-lg">{current.line}</p>
					<p className="text-base-content/75 m-0 leading-relaxed">{current.about}</p>
				</div>
				<div className="flex min-w-0 flex-[2_1_360px] flex-col gap-3.5">
					{current.ways.map((w) => (
						<div key={w.label} className="flex flex-col gap-1">
							<span className="font-ui text-base-content font-semibold">{w.label}</span>
							<span className="text-base-content/75 leading-relaxed">{w.text}</span>
						</div>
					))}
					<div className="font-ui flex flex-wrap gap-2 pt-1">
						<Link to="/contact" data-testid="demo-contact-link" className="btn btn-primary">
							{demosPage.talk} {current.name}
							<ArrowRight className="size-4" />
						</Link>
						{current.links.map((l) => (
							<a
								key={l.href}
								href={l.href}
								target="_blank"
								rel="noreferrer"
								data-testid="demo-link"
								className="btn btn-ghost"
							>
								{l.label}
								<ExternalLink className="size-3.5" />
							</a>
						))}
						{live && (
							<a
								href={frameUrl(current.id, { path: current.views[view - 1]?.path })}
								target="_blank"
								rel="noreferrer"
								data-testid="demo-open-frame"
								className="btn btn-ghost"
							>
								{demosPage.openFrame}
								<ExternalLink className="size-3.5" />
							</a>
						)}
					</div>
				</div>
			</section>
		</div>
	)
}
