/**
 * A vignette's script: the steps a scene would take, as data. The verbs and targets are
 * Scenetest's (`click demo-view 2` is `{ click: 'demo-view 2' }`), so a script can move to a
 * real scene player later.
 *
 * A target follows Scenetest's selector grammar, cut down: each word is a `data-testid` or an
 * `aria-label`, searched for inside the previous match. A word that is the `data-key` of the
 * element just matched narrows to that element instead, so `library-result sonja-rila
 * library-bookmark` is the bookmark button inside the result whose key is `sonja-rila`.
 */
export type Step =
	| { see: string }
	| { seeText: string }
	| { click: string }
	| { typeInto: string; text: string }
	| { wait: number }

export type Script = Step[]

export type PlayOptions = {
	signal: AbortSignal
	/** Resolves when the vignette may go on: it is on screen and the tab is visible. */
	ready?: () => Promise<void>
	/** Called before a click lands, with the element, so the stage can move a pointer to it. */
	point?: (el: HTMLElement) => Promise<void> | void
	/** Milliseconds between typed characters. */
	typing?: number
	/** How long `see` and `seeText` wait before the script fails. */
	timeout?: number
	/** Called as each step starts, with its index, and once more with the script's length at the end. */
	onStep?: (index: number) => void
}

export class ScriptFailed extends Error {}

export function find(root: Element, target: string): HTMLElement | undefined {
	const words = target.trim().split(/\s+/)
	let scope: Element[] = [root]
	for (let i = 0; i < words.length; i++) {
		const word = words[i].replace(/["\\]/g, '\\$&')
		const css = `[data-testid="${word}"], [aria-label="${word}"]`
		let found = scope.flatMap((el) => [...el.querySelectorAll(css)])
		const keyed = found.filter((el) => el.getAttribute('data-key') === words[i + 1])
		if (i + 1 < words.length && keyed.length) {
			found = keyed
			i++
		}
		if (!found.length) return undefined
		scope = found
	}
	return scope[0] as HTMLElement
}

const sleep = (ms: number, signal: AbortSignal) =>
	new Promise<void>((resolve, reject) => {
		if (signal.aborted) return reject(signal.reason)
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

async function waitFor<T>(
	look: () => T | null | undefined,
	what: string,
	{ signal, timeout = 3000 }: PlayOptions
): Promise<T> {
	const until = Date.now() + timeout
	for (;;) {
		const found = look()
		if (found) return found
		if (Date.now() > until) throw new ScriptFailed(`Did not see ${what}`)
		await sleep(50, signal)
	}
}

const element = (root: HTMLElement, target: string, options: PlayOptions) =>
	waitFor(() => find(root, target), target, options)

/** Sets a field's value the way typing does, so React's `onChange` hears it. */
function setValue(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
	const proto = Object.getPrototypeOf(field) as object
	Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, value)
	field.dispatchEvent(new Event('input', { bubbles: true }))
}

export async function play(root: HTMLElement, script: Script, options: PlayOptions) {
	const { signal, ready, point, typing = 45, onStep } = options
	for (const [index, step] of script.entries()) {
		await ready?.()
		if (signal.aborted) throw signal.reason
		onStep?.(index)
		if ('wait' in step) await sleep(step.wait, signal)
		else if ('see' in step) await element(root, step.see, options)
		else if ('seeText' in step)
			await waitFor(() => root.textContent?.includes(step.seeText), `“${step.seeText}”`, options)
		else if ('click' in step) {
			const el = await element(root, step.click, options)
			await point?.(el)
			if (signal.aborted) throw signal.reason
			el.click()
		} else {
			const field = (await element(root, step.typeInto, options)) as HTMLInputElement
			await point?.(field)
			for (let i = 1; i <= step.text.length; i++) {
				setValue(field, step.text.slice(0, i))
				await sleep(typing, signal)
			}
		}
	}
	onStep?.(script.length)
}

/** A step as Scenetest writes it in a Markdown scene: `typeInto library-search evening`. */
export function sceneLine(step: Step) {
	if ('wait' in step) return `wait ${step.wait}`
	if ('see' in step) return `see ${step.see}`
	if ('seeText' in step) return `seeText ${step.seeText}`
	if ('click' in step) return `click ${step.click}`
	return `typeInto ${step.typeInto} ${step.text}`
}
