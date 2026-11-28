import type { DemoCopy } from '#/content/demos'

/**
 * Drawings of each app in EMJU's own colours. They stand in where the app itself cannot run:
 * an app that is not ready yet, or a screen too narrow for the live demo.
 */
export function Illustration({ id }: { id: DemoCopy['id'] }) {
	const Drawing = drawings[id]
	return (
		<div
			data-testid="demo-illustration"
			className="bg-base-100 flex min-h-[400px] flex-col justify-center px-5 py-12 sm:px-[clamp(20px,6vw,96px)]"
		>
			<div className="mx-auto flex w-full max-w-160 flex-col gap-3.5">
				<Drawing />
			</div>
		</div>
	)
}

const card = 'rounded-field border-base-content/25 border px-3.5 py-3'
const small = 'text-base-content/60 block text-xs'

function Sporelight() {
	return (
		<div className="flex flex-col gap-2 text-sm">
			<div className={`${card} bg-base-200`}>
				<span className={small}>Source · a news article</span>
				<span className="text-base-content">
					A committee member says they’ll back the bill at markup.
				</span>
			</div>
			<div className={`${card} flex justify-between gap-3 border-dashed`}>
				<span>
					<span className={small}>Agent review</span>
					<span className="text-base-content">Reads as: support</span>
				</span>
				<span className="text-base-content/60 self-center text-xs">not checked</span>
			</div>
			<div className={`${card} border-primary bg-primary/15 flex justify-between gap-3`}>
				<span>
					<span className={small}>Editor review</span>
					<span className="text-base-content font-semibold">Reads as: support</span>
				</span>
				<span className="text-primary-content self-center text-xs font-semibold">
					published
				</span>
			</div>
		</div>
	)
}

const stages: [string, 'done' | 'now' | 'next'][] = [
	['Inventory', 'done'],
	['Profile', 'done'],
	['Dev parity', 'now'],
	['Prod parity', 'next'],
	['Good enough', 'next'],
]
const cells: [string, string, string, string, 'ok' | 'changed' | 'not run'][] = [
	['/', '200 · 84ms', '200', '200', 'ok'],
	['/blog/[slug]', '200 · 112ms', '200', '200 · faster', 'ok'],
	['/old-events', '301', '301', '301 → 308', 'changed'],
	['/about', '200 · 61ms', '200', 'not run', 'not run'],
]

function Harness() {
	const cell = 'rounded-selector p-1.5'
	return (
		<div className="flex flex-col gap-3">
			<div className="font-ui flex flex-wrap gap-1 text-xs font-medium">
				{stages.map(([label, state]) => (
					<span
						key={label}
						className={`rounded-selector px-2 py-1 ${state === 'done' ? 'bg-success/15' : state === 'now' ? 'bg-primary text-primary-content' : 'border-base-content/25 text-base-content/60 border'}`}
					>
						{label}
					</span>
				))}
			</div>
			<div className="grid grid-cols-[1.6fr_1fr_1fr_1fr] items-center gap-1 text-xs">
				<span className="text-base-content/60">Route</span>
				<span className="text-base-content/60">current · prod</span>
				<span className="text-base-content/60">current · dev</span>
				<span className="text-base-content/60">port · dev</span>
				{cells.map(([route, prod, dev, port, state]) => (
					<div key={route} className="contents">
						<span className="text-base-content font-medium">{route}</span>
						<span className={`${cell} bg-success/15`}>{prod}</span>
						<span className={`${cell} bg-success/15`}>{dev}</span>
						<span
							className={`${cell} ${state === 'ok' ? 'bg-success/15' : state === 'changed' ? 'bg-error/15 font-semibold' : 'bg-base-200 text-base-content/60'}`}
						>
							{port}
						</span>
					</div>
				))}
			</div>
		</div>
	)
}

function Scenetest() {
	const step = 'rounded-field border px-2.5 py-2 font-medium'
	const lines: [string, string, boolean][] = [
		['alice', 'posts a comment', true],
		['bob', 'should see alice’s comment', true],
		['alice', 'should see 1 new reply', false],
	]
	return (
		<div className="flex flex-col gap-3.5">
			<div className="flex flex-wrap items-center gap-1.5 text-xs">
				<span className={`${step} border-base-content/25 bg-base-200`}>Pull request #412</span>
				<span aria-hidden className="text-base-content/40">
					→
				</span>
				<span className={`${step} border-base-content/25 bg-base-200`}>Watcher</span>
				<span aria-hidden className="text-base-content/40">
					→
				</span>
				<span className={`${step} border-primary bg-primary/15 font-semibold`}>
					Test box · running
				</span>
				<span aria-hidden className="text-base-content/40">
					→
				</span>
				<span className={`${step} border-base-content/25 text-base-content/60 border-dashed`}>
					Report
				</span>
			</div>
			<div className="flex flex-col gap-1.5 text-sm">
				{lines.map(([who, what, done]) => (
					<div key={what} className="rounded-field bg-base-200 flex gap-3 px-2.5 py-2">
						<span className="text-base-content w-16 font-semibold">{who}</span>
						<span className="flex-1">{what}</span>
						<span className={done ? 'text-success font-semibold' : 'text-base-content/60'}>
							{done ? '✓' : '…'}
						</span>
					</div>
				))}
			</div>
		</div>
	)
}

const recognise = [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]
const produce = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0]

function Sunlo() {
	return (
		<div className="flex flex-col gap-3.5">
			<div className="rounded-box border-base-300 bg-base-200 flex flex-col gap-1 border p-5">
				<span lang="kn" className="text-base-content text-3xl leading-snug font-semibold">
					ಹೇಗಿದ್ದೀರಾ?
				</span>
				<span>How are you? (polite)</span>
				<span className="text-base-content/60 text-xs">
					Asked for by a learner · answered by a native speaker
				</span>
			</div>
			<div className="grid grid-cols-[5.5rem_repeat(14,minmax(0,1fr))] items-center gap-[3px] text-xs">
				<span className="text-base-content/60">Recognise</span>
				{recognise.map((on, i) => (
					<span key={i} className={on ? 'bg-primary h-2.5 rounded-[3px]' : ''} />
				))}
				<span className="text-base-content/60">Produce</span>
				{produce.map((on, i) => (
					<span key={i} className={on ? 'bg-mark-teal h-2.5 rounded-[3px]' : ''} />
				))}
			</div>
		</div>
	)
}

function Rsvp() {
	return (
		<div className="flex flex-col gap-3">
			<div className="rounded-box flex h-45 flex-col items-center justify-center gap-2 bg-[oklch(32%_0.06_320)] text-[oklch(94%_0.02_320)]">
				<span aria-hidden className="h-3.5 w-px bg-current opacity-60" />
				<span className="text-[2.75rem]">
					lea<span className="text-primary">r</span>ner
				</span>
				<span aria-hidden className="h-3.5 w-px bg-current opacity-60" />
			</div>
			<div className="text-base-content/60 flex flex-wrap justify-between gap-3 text-xs">
				<span>Today: Atkinson Hyperlegible · light on plum · one word at a time</span>
				<span className="text-base-content text-sm font-semibold">320 wpm</span>
			</div>
		</div>
	)
}

function Pomoduo() {
	return (
		<div className="flex flex-wrap items-center gap-6">
			<div className="relative size-37 flex-none">
				<svg width="148" height="148" viewBox="0 0 148 148" aria-hidden>
					<circle
						cx="74"
						cy="74"
						r="64"
						fill="none"
						className="stroke-base-300"
						strokeWidth="10"
					/>
					<circle
						cx="74"
						cy="74"
						r="64"
						fill="none"
						className="stroke-accent"
						strokeWidth="10"
						strokeLinecap="round"
						strokeDasharray="402"
						strokeDashoffset="114"
						transform="rotate(-90 74 74)"
					/>
				</svg>
				<div className="absolute inset-0 flex flex-col items-center justify-center">
					<span className="text-base-content text-3xl font-semibold">17:52</span>
					<span className="text-base-content/60 text-xs">focus · 2 of 4</span>
				</div>
			</div>
			<div className="flex flex-[1_1_180px] flex-col gap-2.5 text-sm">
				{[
					['E', 'Fix the onboarding copy', 'bg-primary text-primary-content'],
					['R', 'Read two papers', 'bg-mark-teal text-base-content'],
				].map(([initial, intention, colours]) => (
					<div key={initial} className="flex items-center gap-2">
						<span
							className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${colours}`}
						>
							{initial}
						</span>
						<span>{intention}</span>
					</div>
				))}
				<span className="text-base-content/60">Next break: dance 2 · call 0</span>
			</div>
		</div>
	)
}

const drawings: Record<DemoCopy['id'], () => React.JSX.Element> = {
	sporelight: Sporelight,
	harness: Harness,
	scenetest: Scenetest,
	sunlo: Sunlo,
	'rsvp-reader': Rsvp,
	pomoduo: Pomoduo,
}
