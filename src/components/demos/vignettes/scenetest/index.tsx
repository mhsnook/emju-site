// Upstream: scenetest/scenetest-js packages/dashboard/src/runner.tsx @ d0a6dd8fd0d149dbafffb2335156d9e9834beadf
import { useRef, useState } from 'react'

import { sceneLine } from '#/lib/vignette-script'

import { VignetteStage } from '../stage'
import { Showcase, showcaseScript } from '../sunlo'
import type { Check } from '../sunlo/checks'

const actor = 'learner'
const sceneName = 'learner picks phrases and reviews one'
const file = 'scenetest/scenes/library.spec.md'
/** The Markdown scene, line by line; a step's line is its index plus `firstStep`. */
const source = [
	`# ${sceneName}`,
	'',
	`${actor}:`,
	'',
	...showcaseScript.map((s) => `- ${sceneLine(s)}`),
]
const firstStep = 4

type Done = { line: string; ms: number }

/**
 * Scenetest's runner beside the app it is driving. Its scene is the same script the Sunlo panel
 * plays, so each line it highlights is the step happening on the right.
 */
export function ScenetestRunner() {
	const [step, setStep] = useState(-1)
	const [timeline, setTimeline] = useState<Done[]>([])
	const [passed, setPassed] = useState<Check[]>([])
	const [stopped, setStopped] = useState(false)
	const started = useRef(0)

	const onStep = (index: number) => {
		const now = performance.now()
		const ms = Math.round(now - started.current)
		started.current = now
		if (index > 0) setTimeline((t) => [...t, { line: sceneLine(showcaseScript[index - 1]), ms }])
		setStep(index)
	}
	const onRun = () => {
		setStep(-1)
		setTimeline([])
		setPassed([])
	}
	const onCheck = (check: Check) =>
		setPassed((p) => (p.some((c) => c.name === check.name) ? p : [...p, check]))

	const done = step >= showcaseScript.length
	const status = stopped ? 'stopped' : done ? 'completed' : 'running'
	const current = stopped || done ? -1 : step + firstStep

	return (
		<div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
			<div
				data-testid="scenetest-runner"
				data-state={status}
				className="scenetest-dashboard rounded-box h-[26rem] border border-black/40 shadow-lg lg:h-[40rem]"
			>
				<div className="dashboard-nav">
					<h1>
						<span className="logo" aria-hidden>
							🎬
						</span>
						Scenetest
					</h1>
					<span className="conn connected" title="connected" />
					<div className="status-bar">
						<span className="ok">✓ {passed.length}</span>
						<span className="fail">✗ 0</span>
					</div>
				</div>
				<aside className="detail">
					<h3>
						<span className={`icon ${status === 'stopped' ? '' : status}`}>
							{status === 'completed' ? '✓' : status === 'running' ? '◐' : '■'}
						</span>{' '}
						{sceneName}
					</h3>
					<div className="meta-row">
						<span className="pill">team 0</span>
						<span className="pill" title={file}>
							{file.split('/').pop()}
							{current >= 0 ? `:${current + 1}` : ''}
						</span>
					</div>
					{stopped && (
						<p data-testid="scenetest-stopped" className="empty">
							Stopped: you took over the app.
						</p>
					)}
					<pre className="snippet">
						{source.map((text, i) => (
							<div
								key={i}
								className={`row-line ${i === current ? 'now' : i < current || done ? 'done' : ''}`}
							>
								<span className="ln">{i + 1}</span>
								{text}
							</div>
						))}
					</pre>
					<h4>Assertions</h4>
					<ul className="alist" data-testid="scenetest-checks">
						{passed.length === 0 ? (
							<li className="empty">(none yet)</li>
						) : (
							passed.map((c) => (
								<li key={c.name} className="pass" title={c.file}>
									✓ {c.name}
								</li>
							))
						)}
					</ul>
					<h4>Timeline</h4>
					<ul className="st-timeline">
						{timeline.map((t, i) => (
							<li key={i}>
								{actor}: {t.line} ({t.ms}ms)
							</li>
						))}
					</ul>
				</aside>
			</div>

			<VignetteStage
				script={showcaseScript}
				onStep={onStep}
				onRun={onRun}
				onHandOver={() => setStopped(true)}
			>
				<Showcase onCheck={onCheck} />
			</VignetteStage>
		</div>
	)
}
