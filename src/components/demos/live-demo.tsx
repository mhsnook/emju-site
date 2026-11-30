import { fit, frameSandbox, frameUrl, listen, send } from '@emju/demo-kit/host'
import type { FrameMessage } from '@emju/demo-kit/messages'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'

type Demo = {
	id: string
	width: number
	screens?: Record<string, string>[]
	room?: string
}

type Props = {
	demo: Demo
	name: string
	/** Shown before the name while the app starts. */
	loading: string
	/** Shown greyed out while the app starts, and as it is if the app never says it is ready. */
	fallback: ReactNode
	/** What each screen is called, when there are several. */
	screenLabels?: string[]
	path?: string
	/** Goes up on every view click, so clicking the view already shown brings the app back to it. */
	visit: number
	/** A variant of the frame document for the first screen, e.g. one that allows a video host. */
	variant?: string
	onLocation: (href: string) => void
	onBlocked: (what: string) => void
	onStalled: (stalled: boolean) => void
}

/** How long a frame has to say it is ready before the window gives up and shows the fallback. */
const stallMs = 12_000

/**
 * The app, running in frames of its own build: one screen, or several members' screens side by
 * side, each laid out at the app's own width and scaled to its share of the window. Changing
 * `path` moves the apps' routers without reloading them, so what a visitor did in one view is
 * still there in the next.
 */
export function LiveDemo({
	demo,
	name,
	loading,
	fallback,
	screenLabels,
	path,
	visit,
	variant,
	onLocation,
	onBlocked,
	onStalled,
}: Props) {
	const screens = demo.screens ?? [{}]
	const frames = useRef<(HTMLIFrameElement | null)[]>([])
	const room = useRef<HTMLIFrameElement>(null)
	const stage = useRef<HTMLDivElement>(null)
	const [channel] = useState(() => crypto.randomUUID())
	const [roomReady, setRoomReady] = useState(!demo.room)
	const [ready, setReady] = useState<boolean[]>(() => screens.map(() => false))
	const allReady = ready.every(Boolean)
	const shown = useRef(`${visit}:${path}`)
	const [stalled, setStalled] = useState(false)
	const stall = useEffectEvent(onStalled)

	useEffect(() => {
		if (allReady) {
			setStalled(false)
			stall(false)
			return
		}
		const timer = setTimeout(() => {
			setStalled(true)
			stall(true)
		}, stallMs)
		return () => clearTimeout(timer)
	}, [allReady])

	useEffect(() => {
		if (!demo.room) return
		return listen(room.current!, (m) => m.type === 'ready' && setRoomReady(true))
	}, [demo.room])

	const heard = useEffectEvent((i: number, message: FrameMessage) => {
		if (message.type === 'ready') setReady((r) => r.map((v, j) => (j === i ? true : v)))
		else if (message.type === 'location' && i === 0) onLocation(message.href)
		else if (message.type === 'blocked') onBlocked(message.what)
	})

	const everyFrame = (fn: (frame: HTMLIFrameElement) => void) =>
		frames.current.forEach((f) => f && fn(f))

	useEffect(() => {
		if (!allReady || !path || `${visit}:${path}` === shown.current) return
		shown.current = `${visit}:${path}`
		everyFrame((f) => send(f, { type: 'navigate', to: path }))
	}, [allReady, path, visit])

	// The app opens in EMJU's colours and moves to its own once it is on screen.
	useEffect(() => {
		if (!allReady) return
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return
				everyFrame((f) => send(f, { type: 'morph', ms: still ? 0 : 1200 }))
				observer.disconnect()
			},
			{ threshold: 0.4 }
		)
		observer.observe(stage.current!)
		return () => observer.disconnect()
	}, [allReady])

	return (
		<div
			ref={stage}
			data-testid="demo-stage"
			className="bg-base-200 relative flex min-h-0 flex-1 gap-px overflow-hidden"
		>
			{demo.room && (
				<iframe
					ref={room}
					src={frameUrl(demo.id, { channel }, demo.room)}
					title={`${name}, the shared session behind the screens`}
					sandbox={frameSandbox}
					hidden
				/>
			)}
			{roomReady &&
				screens.map((params, i) => (
					<Screen
						key={`${i}:${i === 0 ? (variant ?? '') : ''}`}
						src={frameUrl(
							demo.id,
							{ ...params, channel, path },
							i === 0 && variant ? `frame-${variant}` : 'frame'
						)}
						width={demo.width}
						label={screens.length > 1 ? screenLabels?.[i] : undefined}
						title={`${name}${screenLabels?.[i] ? `, ${screenLabels[i]}` : ''}, running in a demo frame`}
						shown={ready[i]}
						onFrame={(f) => (frames.current[i] = f)}
						onMessage={(m) => heard(i, m)}
						onRemount={() => setReady((r) => r.map((v, j) => (j === i ? false : v)))}
					/>
				))}
			{!allReady && (
				<div className="bg-base-100 absolute inset-0 flex flex-col overflow-auto">
					<div
						aria-hidden={!stalled}
						className={`flex flex-1 flex-col *:flex-1 ${stalled ? '' : 'opacity-40 grayscale'}`}
					>
						{fallback}
					</div>
					{!stalled && (
						<p
							data-testid="demo-loading"
							className="pointer-events-none absolute inset-0 m-0 flex items-center justify-center"
						>
							<span className="font-ui bg-base-100 text-base-content rounded-full px-4 py-2 text-sm shadow">
								{loading} {name}…
							</span>
						</p>
					)}
				</div>
			)}
		</div>
	)
}

type ScreenProps = {
	src: string
	width: number
	label?: string
	title: string
	shown: boolean
	onFrame: (frame: HTMLIFrameElement | null) => void
	onMessage: (message: FrameMessage) => void
	onRemount: () => void
}

function Screen({ src, width, label, title, shown, onFrame, onMessage, onRemount }: ScreenProps) {
	const stage = useRef<HTMLDivElement>(null)
	const frame = useRef<HTMLIFrameElement>(null)
	// Later views reach the app by message; a new address would reload it.
	const [opened] = useState(src)
	const message = useEffectEvent(onMessage)
	const remount = useEffectEvent(onRemount)
	const register = useEffectEvent(onFrame)

	useEffect(() => {
		register(frame.current)
		return () => register(null)
	}, [])
	useEffect(() => {
		remount()
		const stop = fit(stage.current!, frame.current!, width)
		const unlisten = listen(frame.current!, message)
		return () => {
			stop()
			unlisten()
		}
	}, [width])

	return (
		<div className="flex min-w-0 flex-1 flex-col">
			{label && (
				<p
					data-testid="demo-screen-label"
					className="font-ui bg-base-100 text-base-content/70 m-0 px-3 py-1.5 text-xs"
				>
					{label}
				</p>
			)}
			<div ref={stage} className="relative min-h-0 flex-1 overflow-hidden">
				<iframe
					ref={frame}
					src={opened}
					title={title}
					sandbox={frameSandbox}
					data-testid="demo-frame"
					className={`border-0 transition-opacity duration-300 ${shown ? 'opacity-100' : 'opacity-0'}`}
				/>
			</div>
		</div>
	)
}
