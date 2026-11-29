import {
	createContext,
	use,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
	type ReactNode,
} from 'react'

import { play, type Script } from '#/lib/vignette-script'

type Props = {
	script: Script
	/** Pause between the end of the script and the next run, which starts from a fresh panel. */
	rest?: number
	className?: string
	/** As each step starts, with its index; with the script's length when the run is over. */
	onStep?: (index: number) => void
	/** A run starts over from a fresh panel. */
	onRun?: () => void
	/** The visitor has taken the panel over, and the script has stopped for good. */
	onHandOver?: () => void
	children: ReactNode
}

type Pointer = { x: number; y: number; pressed: boolean }

const OnScreen = createContext(true)

/** Whether the stage is on screen in a visible tab. A panel with its own clock pauses while not. */
export const useOnScreen = () => use(OnScreen)

/**
 * Plays a vignette's script on a loop over its panel. It waits while the stage is off screen or
 * the tab is hidden, and stops for good once the visitor clicks, types in or focuses the panel. Not on
 * `pointerdown`: on a phone that fires for a finger that is only scrolling past.
 */
export function VignetteStage({
	script,
	rest = 2400,
	className = '',
	onStep,
	onRun,
	onHandOver,
	children,
}: Props) {
	const root = useRef<HTMLDivElement>(null)
	const [run, setRun] = useState(0)
	const [handed, setHanded] = useState(false)
	const [pointer, setPointer] = useState<Pointer>()
	const [onScreen, setOnScreen] = useState(false)
	const seen = useRef(false)
	const wake = useRef<() => void>(undefined)

	useEffect(() => {
		let inView = false
		const update = () => {
			const now = inView && !document.hidden
			seen.current = now
			setOnScreen(now)
			if (now) wake.current?.()
		}
		const observer = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting
				update()
			},
			{ threshold: 0.3 }
		)
		observer.observe(root.current!)
		document.addEventListener('visibilitychange', update)
		return () => {
			observer.disconnect()
			document.removeEventListener('visibilitychange', update)
		}
	}, [])

	const stepped = useEffectEvent((index: number) => onStep?.(index))
	const restarted = useEffectEvent(() => onRun?.())

	useEffect(() => {
		if (handed) return
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
		const el = root.current!
		const abort = new AbortController()
		const { signal } = abort

		const ready = () =>
			seen.current
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						wake.current = resolve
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
		const again = () => {
			if (signal.aborted) return
			setPointer(undefined)
			setRun((n) => n + 1)
		}

		restarted()
		play(el, script, { signal, ready, point, onStep: stepped })
			.then(() => pause(rest))
			// A failed step restarts the panel rather than leaving it half-played.
			.then(again, again)

		return () => {
			abort.abort()
			setPointer(undefined)
		}
	}, [script, rest, run, handed])

	const takeOver = (event: { isTrusted: boolean }) => {
		if (!event.isTrusted || handed) return
		setHanded(true)
		onHandOver?.()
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
			<OnScreen value={onScreen}>
				<div key={run} className="contents">
					{children}
				</div>
			</OnScreen>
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
