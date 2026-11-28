import { fit, frameSandbox, frameUrl, listen, send } from '@emju/demo-kit/host'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { demosPage } from '#/content/demos'

type Props = {
	id: string
	name: string
	size: { width: number; height: number }
	path?: string
	/** Goes up on every view click, so clicking the view already shown brings the app back to it. */
	visit: number
	onLocation: (href: string) => void
	onBlocked: (what: string) => void
}

/**
 * The app, running in a frame of its own build. It lays out at its own size and is scaled to the
 * window. Changing `path` moves the app's router without reloading it, so what a visitor did in
 * one view is still there in the next.
 */
export function LiveDemo({ id, name, size, path, visit, onLocation, onBlocked }: Props) {
	const stage = useRef<HTMLDivElement>(null)
	const frame = useRef<HTMLIFrameElement>(null)
	const [src] = useState(() => frameUrl(id, { path }))
	const [ready, setReady] = useState(false)
	const shown = useRef(`${visit}:${path}`)

	const heard = useEffectEvent((message: Parameters<Parameters<typeof listen>[1]>[0]) => {
		if (message.type === 'ready') setReady(true)
		else if (message.type === 'location') onLocation(message.href)
		else if (message.type === 'blocked') onBlocked(message.what)
	})

	useEffect(() => fit(stage.current!, frame.current!, size), [size])
	useEffect(() => listen(frame.current!, heard), [])

	useEffect(() => {
		if (!ready || !path || `${visit}:${path}` === shown.current) return
		shown.current = `${visit}:${path}`
		send(frame.current!, { type: 'navigate', to: path })
	}, [ready, path, visit])

	// The app opens in EMJU's colours and moves to its own once it is on screen.
	useEffect(() => {
		if (!ready) return
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return
				send(frame.current!, { type: 'morph', ms: still ? 0 : 1200 })
				observer.disconnect()
			},
			{ threshold: 0.4 }
		)
		observer.observe(stage.current!)
		return () => observer.disconnect()
	}, [ready])

	return (
		<div
			ref={stage}
			data-testid="demo-stage"
			className="bg-base-200 relative overflow-hidden"
			style={{ aspectRatio: `${size.width} / ${size.height}` }}
		>
			<iframe
				ref={frame}
				src={src}
				title={`${name}, running in a demo frame`}
				sandbox={frameSandbox}
				data-testid="demo-frame"
				className={`border-0 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
			/>
			{!ready && (
				<p
					data-testid="demo-loading"
					className="font-ui text-base-content/60 absolute inset-0 flex items-center justify-center text-sm"
				>
					{demosPage.loading} {name}…
				</p>
			)}
		</div>
	)
}
