import { useEffect, useRef, useState, type ReactNode } from 'react'

import { play, type Script } from '#/lib/vignette-script'

type Props = {
	script: Script
	/** Pause between the end of the script and the next run, which starts from a fresh panel. */
	rest?: number
	className?: string
	children: ReactNode
}

type Pointer = { x: number; y: number; pressed: boolean }

/**
 * Plays a vignette's script on a loop over its panel. It waits while the stage is off screen or
 * the tab is hidden, and stops for good once the visitor clicks, types in or focuses the panel. Not on
 * `pointerdown`: on a phone that fires for a finger that is only scrolling past.
 */
export function VignetteStage({ script, rest = 2400, className = '', children }: Props) {
	const root = useRef<HTMLDivElement>(null)
	const [run, setRun] = useState(0)
	const [handed, setHanded] = useState(false)
	const [pointer, setPointer] = useState<Pointer>()

	useEffect(() => {
		if (handed) return
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
		const el = root.current!
		const abort = new AbortController()
		const { signal } = abort

		let seen = false
		let wake: (() => void) | undefined
		const check = () => {
			if (seen && !document.hidden) wake?.()
		}
		const observer = new IntersectionObserver(
			([entry]) => {
				seen = entry.isIntersecting
				check()
			},
			{ threshold: 0.3 }
		)
		observer.observe(el)
		document.addEventListener('visibilitychange', check)
		const ready = () =>
			seen && !document.hidden
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						wake = resolve
					})

		const pause = (ms: number) =>
			new Promise<void>((resolve, reject) => {
				const id = setTimeout(resolve, ms)
				signal.addEventListener(
					'abort',
					() => {
						clearTimeout(id)
						reject(signal.reason)
					},
					{ once: true }
				)
			})
		const point = async (target: HTMLElement) => {
			const box = el.getBoundingClientRect()
			const at = target.getBoundingClientRect()
			const x = at.left - box.left + at.width / 2
			const y = at.top - box.top + at.height / 2
			setPointer({ x, y, pressed: false })
			await pause(650)
			setPointer({ x, y, pressed: true })
			await pause(160)
			setPointer((p) => p && { ...p, pressed: false })
		}

		play(el, script, { signal, ready, point })
			.then(() => pause(rest))
			.then(() => {
				if (signal.aborted) return
				setPointer(undefined)
				setRun((n) => n + 1)
			})
			.catch(() => {
				// A failed step restarts the panel rather than leaving it half-played.
				if (signal.aborted) return
				setPointer(undefined)
				setRun((n) => n + 1)
			})

		return () => {
			abort.abort()
			setPointer(undefined)
			observer.disconnect()
			document.removeEventListener('visibilitychange', check)
		}
	}, [script, rest, run, handed])

	const takeOver = (event: { isTrusted: boolean }) => {
		if (event.isTrusted && !handed) setHanded(true)
	}

	return (
		<div
			ref={root}
			data-testid="vignette-stage"
			data-state={handed ? 'yours' : 'playing'}
			onClickCapture={takeOver}
			onKeyDown={takeOver}
			onFocus={takeOver}
			className={`relative ${className}`}
		>
			<div key={run} className="contents">
				{children}
			</div>
			{pointer && (
				<span
					aria-hidden
					className="pointer-events-none absolute z-20 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-neutral-800/45 shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_2px_6px_rgba(0,0,0,0.3)] transition-[left,top,scale] duration-500 ease-out"
					style={{ left: pointer.x, top: pointer.y, scale: pointer.pressed ? 0.7 : 1 }}
				/>
			)}
		</div>
	)
}
