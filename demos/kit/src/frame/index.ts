/**
 * The runtime inside a demo frame. Importing it installs the guards, so a demo's entry imports
 * it before anything else: ES modules run in import order, and app code that reads
 * `localStorage` or `fetch` at load must find ours.
 */
import type { FrameConfig } from '../config.ts'
import { unwrap, wrap, type FrameMessage, type HostMessage } from '../messages.ts'
import { cookieJar, memoryStorage } from './storage.ts'

type Answer = (request: Request) => Response | undefined | Promise<Response | undefined>
type Handlers = {
	[K in HostMessage['type']]: Set<(message: Extract<HostMessage, { type: K }>) => void>
}

const config: FrameConfig = JSON.parse(document.getElementById('demo-config')?.textContent || '{}')
const params = new URLSearchParams(location.search)
const embedded = window.parent !== window
const blocked: string[] = []
const violations: string[] = []
const answers: Answer[] = []
const handlers: Handlers = { navigate: new Set(), morph: new Set(), content: new Set() }
let internalLink: ((href: string) => void) | undefined
// Read by the gates and by tests through the page.
const state = { ready: false, blocked, violations }
Object.defineProperty(window, '__emjuDemo', { value: state })

const post = (message: FrameMessage) => {
	if (embedded) window.parent.postMessage(wrap(message), location.origin)
}
const report = (what: string) => {
	blocked.push(what)
	post({ type: 'blocked', what })
}
const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

document.addEventListener('securitypolicyviolation', (e) =>
	violations.push(`${e.violatedDirective} ${e.blockedURI}`)
)

const local = memoryStorage(config.storage)
const session = memoryStorage()
const cookies = cookieJar()
Object.defineProperty(window, 'localStorage', { configurable: true, get: () => local })
Object.defineProperty(window, 'sessionStorage', { configurable: true, get: () => session })
Object.defineProperty(document, 'cookie', {
	configurable: true,
	get: cookies.get,
	set: cookies.set,
})
Object.defineProperty(window, 'indexedDB', { configurable: true, get: () => undefined })
if ('serviceWorker' in navigator) {
	Object.defineProperty(navigator, 'serviceWorker', { configurable: true, get: () => undefined })
}

const network = window.fetch.bind(window)
const matches = (url: string, prefixes?: string[]) => !!prefixes?.some((p) => url.startsWith(p))

window.fetch = async (input, init) => {
	const request = new Request(input, init)
	if (matches(request.url, config.pass)) return network(request)
	for (const answer of answers) {
		const response = await answer(request.clone())
		if (response) return response
	}
	if (!matches(request.url, config.quiet))
		report(`${request.method} ${new URL(request.url).pathname}`)
	return json(503, { error: config.refusal ?? 'Not available in the demo.' })
}

// Sockets and streams never open. Each reports itself, then closes the way a refused connection does.
class Refused extends EventTarget {
	static readonly CONNECTING = 0
	static readonly OPEN = 1
	static readonly CLOSING = 2
	static readonly CLOSED = 3
	readonly url: string
	readyState = 3
	onopen: ((e: Event) => void) | null = null
	onerror: ((e: Event) => void) | null = null
	onclose: ((e: Event) => void) | null = null
	onmessage: ((e: MessageEvent) => void) | null = null
	constructor(url: string | URL) {
		super()
		this.url = String(url)
		report(this.url)
		setTimeout(() => {
			const error = new Event('error')
			this.onerror?.(error)
			this.dispatchEvent(error)
			if (this instanceof RefusedSocket) {
				const close = new CloseEvent('close', { code: 1006, wasClean: false })
				this.onclose?.(close)
				this.dispatchEvent(close)
			}
		})
	}
	send() {}
	close() {}
}
class RefusedSocket extends Refused {}
window.WebSocket = RefusedSocket as unknown as typeof WebSocket
window.EventSource = Refused as unknown as typeof EventSource

// A link the app's router did not take would load a page inside the frame. Outside links open
// in a new tab; inside ones go to the app's router, if it registered for them.
window.addEventListener('click', (e) => {
	if (e.defaultPrevented || e.button !== 0) return
	const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
	if (!a || a.hasAttribute('download')) return
	const url = new URL(a.href, location.href)
	if (url.origin === location.origin && url.pathname === location.pathname && url.hash) return
	e.preventDefault()
	if (url.origin !== location.origin) {
		window.open(url.href, '_blank', 'noopener')
		post({ type: 'link', href: url.href })
	} else internalLink?.(url.pathname + url.search + url.hash)
})
window.addEventListener('submit', (e) => {
	if (e.defaultPrevented) return
	e.preventDefault()
	report(`${(e.target as HTMLFormElement).method.toUpperCase()} form`)
})

// The frame opens in EMJU's colours and lets go of them when the page says so.
const root = document.documentElement
const dark = config.morphDark && window.matchMedia('(prefers-color-scheme: dark)').matches
const tokens = Object.entries((dark ? config.morphDark : config.morph) ?? {})
for (const [name, value] of tokens) {
	try {
		CSS.registerProperty({ name, syntax: '<color>', inherits: true, initialValue: 'transparent' })
	} catch {
		// Already registered, by the app's own CSS or an earlier load. It still transitions.
	}
	root.style.setProperty(name, value)
}
function morph(ms: number) {
	if (!tokens.length) return
	root.style.setProperty('transition', tokens.map(([name]) => `${name} ${ms}ms ease`).join(', '))
	requestAnimationFrame(() => {
		for (const [name] of tokens) root.style.removeProperty(name)
		setTimeout(() => root.style.removeProperty('transition'), ms + 50)
	})
}
handlers.morph.add((m) => morph(m.ms))

addEventListener('message', (e) => {
	if (e.origin !== location.origin || e.source !== window.parent) return
	const message = unwrap<HostMessage>(e.data)
	if (!message) return
	for (const fn of handlers[message.type] as Set<(m: HostMessage) => void>) fn(message)
})

export const frame = {
	config,
	params,
	/** Where the app should open: the host's `?path=`, else the demo's own. */
	path: params.get('path') ?? config.path ?? '/',
	cookies: cookies.jar,
	/** Answer some requests from inside the tab. The first answer that returns a response wins. */
	answer(fn: Answer) {
		answers.push(fn)
	},
	on<K extends HostMessage['type']>(
		type: K,
		fn: (message: Extract<HostMessage, { type: K }>) => void
	) {
		handlers[type].add(fn)
		return () => void handlers[type].delete(fn)
	},
	/** Links inside the app that its router did not handle. */
	onInternalLink(fn: (href: string) => void) {
		internalLink = fn
	},
	location(href: string) {
		post({ type: 'location', href })
	},
	ready() {
		// Opened on its own, there is no page to say when to let go.
		if (!embedded) morph(0)
		post({ type: 'ready' })
		state.ready = true
	},
}
