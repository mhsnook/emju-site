// Upstream: mhsnook/rsvp-reader src/App.tsx @ 97f7695358538709be87197931a31cb9e5a01a5f
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'

import { useOnScreen } from '../stage'
import { chunkWords, getORP, tokenize } from './tokenizer'

const CHUNK_SIZES = [1, 2, 3, 5, 8, 12] as const

/** Upstream's monospace choice. Its Space Mono comes from Google; here the stack falls back. */
const font = { family: "'Space Mono', ui-monospace, monospace", orpWidth: 10 }

const c = {
	bg: 'bg-sky-50',
	text: 'text-slate-800',
	textMuted: 'text-slate-400',
	textFaint: 'text-slate-300',
	border: 'border-slate-200',
	controlsBg: 'bg-white',
	beforeText: 'text-slate-400',
	afterText: 'text-slate-800',
	progressBg: 'bg-sky-100',
	ctxCurrent: 'text-slate-800 font-bold',
	ctxPast: 'text-slate-300',
	ctxFuture: 'text-slate-500',
	btn: 'border border-slate-200 text-slate-400 rounded-md px-3 py-1.5 text-xs cursor-pointer font-sans hover:border-slate-300 hover:text-slate-500',
	guideLine: 'rgba(0,0,0,0.06)',
	orpShadow: '0 0 20px rgba(245,158,11,0.3)',
}

/** RSVP reader's reading screen: one word at a time, its focus letter fixed in the centre. */
export function Reader({ text, name }: { text: string; name: string }) {
	const { words, delays, quoteDepth } = useMemo(() => tokenize(text), [text])
	const [idx, setIdx] = useState(0)
	const [wpm, setWpm] = useState(300)
	const [playing, setPlaying] = useState(false)
	const [chunkSize, setChunkSize] = useState(1)
	const onScreen = useOnScreen()

	const chunks = useMemo(() => chunkWords(words, delays, chunkSize), [words, delays, chunkSize])
	const chunkIdx = useMemo(() => {
		for (let i = chunks.length - 1; i >= 0; i--) if (idx >= chunks[i].startIdx) return i
		return 0
	}, [chunks, idx])
	const currentChunk = chunks[chunkIdx]

	useEffect(() => {
		if (!playing || !onScreen || !currentChunk) return
		const next = chunks[chunkIdx + 1]
		const id = setTimeout(
			() => {
				if (!next) {
					setPlaying(false)
					setIdx(words.length - 1)
				} else setIdx(next.startIdx)
			},
			(60000 / wpm) * currentChunk.delay
		)
		return () => clearTimeout(id)
	}, [playing, onScreen, currentChunk, chunks, chunkIdx, wpm, words.length])

	const skip = (direction: 1 | -1) => {
		const n = Math.max(1, Math.floor((wpm / 60) * 5))
		setIdx((i) => Math.min(words.length - 1, Math.max(0, i + direction * n)))
		setPlaying(false)
	}

	const sentences = useMemo(() => {
		const result: { start: number; preview: string; paraStart: boolean }[] = []
		let start = 0
		let paraStart = true
		for (let i = 0; i < words.length; i++) {
			if (delays[i] >= 1.8 || i === words.length - 1) {
				result.push({
					start,
					preview: words.slice(start, Math.min(start + 8, i + 1)).join(' '),
					paraStart,
				})
				paraStart = delays[i] >= 4
				start = i + 1
			}
		}
		return result
	}, [words, delays])
	const sentenceIdx = useMemo(() => {
		for (let i = sentences.length - 1; i >= 0; i--) if (idx >= sentences[i].start) return i
		return 0
	}, [idx, sentences])

	const sidebar = useRef<HTMLDivElement>(null)
	useEffect(() => {
		const list = sidebar.current
		const active = list?.querySelector<HTMLElement>('[data-active="true"]')
		if (!list || !active) return
		// Not scrollIntoView, as upstream uses: that would scroll this page too.
		list.scrollTo({
			top: active.offsetTop - list.clientHeight / 2,
			left: active.offsetLeft - list.clientWidth / 2,
			behavior: 'smooth',
		})
	}, [sentenceIdx])

	const keys = (e: KeyboardEvent) => {
		const actions: Record<string, () => void> = {
			Space: () => setPlaying((p) => !p),
			ArrowLeft: () => skip(-1),
			ArrowRight: () => skip(1),
			ArrowUp: () => setWpm((w) => Math.min(1000, w + 20)),
			ArrowDown: () => setWpm((w) => Math.max(80, w - 20)),
		}
		const act = actions[e.code]
		if (!act || (e.target as HTMLElement).tagName === 'INPUT') return
		e.preventDefault()
		act()
	}

	const progress = words.length > 1 ? idx / (words.length - 1) : 0
	const pct = Math.round(progress * 100)
	const minsLeft = Math.ceil((words.length - idx) / wpm)
	const currentWord = words[idx] || ''
	const { before, orp, after } = getORP(currentWord)
	const inQuote = (quoteDepth[idx] || 0) > 0
	const opensQuote = /^[“‘«"]/.test(currentWord)
	const closesQuote = /[”’»"]$/.test(currentWord)
	const orpMaxRem = currentWord.length > 13 ? Math.max(1.4, (3.5 * 13) / currentWord.length) : 3.5
	const chunkFontSize =
		chunkSize >= 8
			? 'clamp(1rem, 2.5vw, 1.75rem)'
			: chunkSize >= 4
				? 'clamp(1.25rem, 3vw, 2.25rem)'
				: 'clamp(1.5rem, 3.5vw, 2.75rem)'
	const ghost = {
		top: '50%',
		transform: 'translateY(-50%)',
		fontSize: 'clamp(2rem, 4.5vw, 3.5rem)',
		fontFamily: font.family,
		opacity: 0.5,
	}

	return (
		<div
			data-testid="rsvp-screen"
			tabIndex={0}
			onKeyDown={keys}
			aria-label="RSVP reader"
			className={`${c.bg} ${c.text} grid h-[36rem] grid-cols-1 grid-rows-[auto_auto_1fr_auto] overflow-hidden font-sans outline-none md:grid-cols-[160px_1fr_220px] md:grid-rows-[1fr_64px]`}
		>
			<div
				className={`border-b md:border-r md:border-b-0 ${c.border} order-1 flex items-center gap-3 px-4 py-2 md:order-none md:flex-col md:items-stretch md:justify-center md:gap-0 md:p-5`}
			>
				<p className="shrink-0 text-[9px] tracking-[0.35em] text-amber-600 uppercase md:mb-5">
					Progress
				</p>
				<div className="relative h-2 flex-1 md:hidden">
					<div className={`${c.progressBg} relative h-full overflow-hidden rounded-md`}>
						<div
							className="absolute top-0 bottom-0 w-0.5 bg-amber-500 transition-[left] duration-400 ease-out"
							style={{ left: `${pct}%`, boxShadow: '0 0 8px rgba(245,158,11,0.5)' }}
						/>
					</div>
				</div>
				<div className="hidden max-h-80 flex-1 flex-col md:flex">
					<div className={`flex-1 ${c.progressBg} relative overflow-hidden rounded-md`}>
						<div
							className="absolute top-0 right-0 left-0 transition-[height] duration-400 ease-out"
							style={{
								height: `${pct}%`,
								background:
									'linear-gradient(to bottom, rgba(245,158,11,0.12), transparent)',
								borderBottom: '1px solid rgba(245,158,11,0.3)',
							}}
						/>
						<div
							className="absolute right-0 left-0 h-0.5 bg-amber-500 transition-[top] duration-400 ease-out"
							style={{ top: `${pct}%`, boxShadow: '0 0 8px rgba(245,158,11,0.5)' }}
						/>
					</div>
				</div>
				<div
					className={`text-xs ${c.textMuted} shrink-0 overflow-hidden leading-loose md:mt-5 md:h-20`}
				>
					<p className={`${c.text} font-semibold`} data-testid="rsvp-progress">
						{pct}%
					</p>
					<p className="hidden md:block">
						{idx.toLocaleString()} / {words.length.toLocaleString()} words
					</p>
					<p className="hidden md:block">
						~{minsLeft < 1 ? '<1' : minsLeft}m left @ {wpm}wpm
					</p>
				</div>
			</div>

			<div className="relative order-3 flex min-h-[200px] flex-col items-center justify-center md:order-none">
				<div aria-hidden className="pointer-events-none absolute inset-0">
					{[
						{ top: 'calc(50% - 3.2rem)', left: 0, right: 0, height: '1px' },
						{ top: 'calc(50% + 3.2rem)', left: 0, right: 0, height: '1px' },
						{ left: '50%', top: 0, bottom: 'calc(50% + 3.2rem)', width: '1px' },
						{ left: '50%', top: 'calc(50% + 3.2rem)', bottom: 0, width: '1px' },
					].map((style, i) => (
						<div
							key={i}
							style={{ position: 'absolute', background: c.guideLine, ...style }}
						/>
					))}
				</div>
				<div className="relative w-full" style={{ height: '4.5rem' }} data-testid="rsvp-word">
					{inQuote && !opensQuote && (
						<div
							className={`absolute ${c.textMuted} pointer-events-none select-none`}
							style={{ left: '1.5rem', ...ghost }}
						>
							&ldquo;
						</div>
					)}
					{inQuote && !closesQuote && (
						<div
							className={`absolute ${c.textMuted} pointer-events-none select-none`}
							style={{ right: '1.5rem', ...ghost }}
						>
							&rdquo;
						</div>
					)}
					{chunkSize === 1 ? (
						<div
							className="absolute"
							style={{
								left: '50%',
								top: '50%',
								transform: `translate(-${font.orpWidth + 0.5}ch, -50%)`,
								fontFamily: font.family,
								fontSize: `clamp(1.4rem, 5vw, ${orpMaxRem}rem)`,
								fontWeight: 700,
								lineHeight: '4.5rem',
								whiteSpace: 'pre',
								userSelect: 'none',
							}}
						>
							<span
								className={`inline-block text-right ${c.beforeText}`}
								style={{ width: `${font.orpWidth}ch` }}
							>
								{before}
							</span>
							<span
								data-testid="rsvp-focus-letter"
								className="text-amber-500"
								style={{ textShadow: c.orpShadow }}
							>
								{orp}
							</span>
							<span className={c.afterText}>{after}</span>
						</div>
					) : (
						<div
							className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-6 text-center ${c.afterText}`}
							style={{
								fontFamily: font.family,
								fontSize: chunkFontSize,
								fontWeight: 700,
								lineHeight: 1.2,
								maxWidth: '90%',
								userSelect: 'none',
							}}
						>
							{currentChunk?.text || ''}
						</div>
					)}
				</div>
				<p className={`absolute bottom-4 text-[11px] ${c.textFaint} max-w-xs truncate`}>
					{name}
				</p>
			</div>

			<div
				className={`border-t md:border-t-0 md:border-l ${c.border} order-2 flex items-center gap-2 overflow-hidden px-3 py-2 md:order-none md:flex-col md:items-stretch md:gap-0 md:p-3`}
			>
				<p className="shrink-0 text-[9px] tracking-[0.35em] whitespace-nowrap text-amber-600 uppercase md:mb-3">
					Sentences
				</p>
				<div
					ref={sidebar}
					className="relative flex flex-1 gap-1 overflow-x-auto md:block md:gap-0 md:space-y-0.5 md:overflow-x-hidden md:overflow-y-auto"
				>
					{sentences.map((s, i) => {
						const isCurrent = i === sentenceIdx
						return (
							<button
								key={s.start}
								type="button"
								data-testid="rsvp-sentence"
								data-key={String(i + 1)}
								data-active={isCurrent}
								onClick={() => {
									setIdx(s.start)
									setPlaying(false)
								}}
								className={`block shrink-0 cursor-pointer rounded px-2 py-1 text-left text-[11px] leading-snug whitespace-nowrap transition-colors hover:bg-sky-100 md:w-full md:truncate md:whitespace-normal ${
									s.paraStart && i > 0 ? 'ml-3 md:mt-3 md:ml-0' : ''
								} ${isCurrent ? `${c.ctxCurrent} bg-sky-100` : i < sentenceIdx ? c.ctxPast : c.ctxFuture}`}
							>
								{s.preview}
							</button>
						)
					})}
				</div>
			</div>

			<div
				className={`flex flex-wrap items-center gap-2 border-t px-3 py-2 md:gap-4 md:px-6 md:py-0 ${c.border} ${c.controlsBg} order-4 md:order-none md:col-span-3`}
			>
				<button type="button" onClick={() => skip(-1)} className={c.btn}>
					↩ 5s
				</button>
				<button
					type="button"
					data-testid="rsvp-play"
					aria-label={playing ? 'Pause' : 'Play'}
					onClick={() => setPlaying((p) => !p)}
					className="min-w-[72px] cursor-pointer rounded-md bg-amber-500 px-5 py-1.5 text-sm font-bold text-white hover:bg-amber-600"
				>
					{playing ? '⏸' : '▶'}
				</button>
				<button type="button" onClick={() => skip(1)} className={c.btn}>
					5s ↪
				</button>
				<div className="flex max-w-72 min-w-[140px] flex-1 items-center gap-2.5">
					<span className={`text-xs ${c.textMuted} whitespace-nowrap`}>{wpm} wpm</span>
					<input
						type="range"
						aria-label="Words per minute"
						min={80}
						max={1000}
						step={20}
						value={wpm}
						onChange={(e) => setWpm(Number(e.target.value))}
						className="h-1 flex-1 accent-amber-500"
					/>
				</div>
				<div
					className={`flex items-center gap-1 ${c.textMuted} text-[11px]`}
					title="Words per chunk"
				>
					<span className="mr-1 hidden sm:inline">chunk</span>
					{CHUNK_SIZES.map((n) => (
						<button
							key={n}
							type="button"
							data-testid="rsvp-chunk"
							data-key={String(n)}
							aria-pressed={chunkSize === n}
							onClick={() => setChunkSize(n)}
							className={`h-6 w-6 cursor-pointer rounded text-[11px] transition-colors ${
								chunkSize === n
									? 'bg-amber-500 font-bold text-white'
									: 'border border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-500'
							}`}
						>
							{n}
						</button>
					))}
				</div>
				<p className={`ml-auto hidden text-[11px] md:block ${c.textFaint} tracking-wide`}>
					space · pause &nbsp;·&nbsp; ←→ skip &nbsp;·&nbsp; ↑↓ speed
				</p>
			</div>
		</div>
	)
}
