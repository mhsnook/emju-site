/**
 * Messages between the page and a demo frame. Both sides are same-origin; every message carries
 * `emjuDemo` so either side can ignore what an app posts on its own account.
 */

export type FrameMessage =
	| { type: 'ready' }
	/** The app's router moved. `href` is a path with its search and hash. */
	| { type: 'location'; href: string }
	/** The app reached for a server. `what` is the method and path, or the socket's URL. */
	| { type: 'blocked'; what: string }
	/** The app tried to open a page outside the frame. */
	| { type: 'link'; href: string }

export type HostMessage =
	| { type: 'navigate'; to: string }
	/** Let go of EMJU's colours and move to the app's own over `ms`. */
	| { type: 'morph'; ms: number }
	/** Content handed in by the page, for demos whose content changes while they run. */
	| { type: 'content'; name: string; value: unknown }

type Envelope<T> = T & { emjuDemo: 1 }

export function wrap<T extends FrameMessage | HostMessage>(message: T): Envelope<T> {
	return { ...message, emjuDemo: 1 }
}

export function unwrap<T extends FrameMessage | HostMessage>(data: unknown): T | undefined {
	if (typeof data !== 'object' || data === null) return undefined
	if ((data as { emjuDemo?: unknown }).emjuDemo !== 1) return undefined
	return data as T
}
