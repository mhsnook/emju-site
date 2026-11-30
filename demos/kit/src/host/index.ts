/**
 * The page's side of a demo frame: keep it scaled to the window, and talk to it.
 */
import { unwrap, wrap, type FrameMessage, type HostMessage } from '../messages.ts'

export type { FrameMessage, HostMessage }

/**
 * `allow-same-origin` with `allow-scripts` means code in a frame can reach `parent` (its DOM,
 * cookies and `fetch`). The sandbox and policy keep honest app code in bounds; they are not a
 * wall against hostile script. Run only code built from pinned commits, plus the hosts a
 * variant allows.
 */
export const frameSandbox =
	'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'

/** The address of a demo's frame document. */
export function frameUrl(
	id: string,
	params: Record<string, string | undefined> = {},
	document = 'frame'
) {
	const search = new URLSearchParams(
		Object.entries(params).filter((e): e is [string, string] => e[1] !== undefined)
	).toString()
	return `/demo/${id}/${document}.html${search ? `?${search}` : ''}`
}

/**
 * Lays the frame out at the app's own width and scales it to the stage's width, so a narrow page
 * never tips the app into its phone layout. The app gets whatever height fills the stage at that
 * scale. Reports the scale so the caller can give up below some size.
 */
export function fit(
	stage: HTMLElement,
	frame: HTMLIFrameElement,
	width: number,
	onScale?: (scale: number) => void
) {
	Object.assign(frame.style, {
		position: 'absolute',
		top: '0',
		left: '0',
		width: `${width}px`,
		transformOrigin: '0 0',
	})
	const apply = () => {
		const scale = stage.clientWidth / width
		frame.style.height = `${stage.clientHeight / scale}px`
		frame.style.transform = `scale(${scale})`
		onScale?.(scale)
	}
	const observer = new ResizeObserver(apply)
	observer.observe(stage)
	apply()
	return () => observer.disconnect()
}

/** Messages from this frame only. */
export function listen(frame: HTMLIFrameElement, fn: (message: FrameMessage) => void) {
	const onMessage = (e: MessageEvent) => {
		if (e.origin !== location.origin || e.source !== frame.contentWindow) return
		const message = unwrap<FrameMessage>(e.data)
		if (message) fn(message)
	}
	window.addEventListener('message', onMessage)
	return () => window.removeEventListener('message', onMessage)
}

export function send(frame: HTMLIFrameElement, message: HostMessage) {
	frame.contentWindow?.postMessage(wrap(message), location.origin)
}
