// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

import { find, play, ScriptFailed } from './vignette-script'

function stage(html: string) {
	const root = document.createElement('div')
	root.innerHTML = html
	document.body.appendChild(root)
	return root
}

describe('find', () => {
	const root = stage(`
		<div data-testid="row" data-key="a"><button data-testid="go">A</button></div>
		<div data-testid="row" data-key="b"><button data-testid="go">B</button></div>
		<button aria-label="Close">x</button>
	`)

	it('finds by test id or aria label', () => {
		expect(find(root, 'go')?.textContent).toBe('A')
		expect(find(root, 'Close')?.textContent).toBe('x')
	})

	it('narrows by key, then searches inside', () => {
		expect(find(root, 'row b')?.getAttribute('data-key')).toBe('b')
		expect(find(root, 'row b go')?.textContent).toBe('B')
	})

	it('finds nothing for a key no element has', () => {
		expect(find(root, 'row c go')).toBeUndefined()
	})
})

describe('play', () => {
	it('clicks the target, pointing at it first', async () => {
		const root = stage('<button data-testid="go" data-key="a">Go</button>')
		const clicked = vi.fn()
		root.querySelector('button')!.addEventListener('click', clicked)
		const point = vi.fn()
		await play(root, [{ click: 'go a' }], { signal: new AbortController().signal, point })
		expect(point).toHaveBeenCalledWith(root.querySelector('button'))
		expect(clicked).toHaveBeenCalledOnce()
	})

	it('waits for something to appear', async () => {
		const root = stage('')
		setTimeout(() => root.insertAdjacentHTML('beforeend', '<p data-testid="late">hi</p>'), 80)
		await play(root, [{ see: 'late' }, { seeText: 'hi' }], {
			signal: new AbortController().signal,
		})
	})

	it('fails when something never appears', async () => {
		const root = stage('')
		await expect(
			play(root, [{ see: 'never' }], { signal: new AbortController().signal, timeout: 100 })
		).rejects.toBeInstanceOf(ScriptFailed)
	})

	it('types a character at a time, firing input events', async () => {
		const root = stage('<input data-testid="field" />')
		const seen: string[] = []
		root.querySelector('input')!.addEventListener('input', (e) => {
			seen.push((e.target as HTMLInputElement).value)
		})
		await play(root, [{ typeInto: 'field', text: 'hey' }], {
			signal: new AbortController().signal,
			typing: 1,
		})
		expect(seen).toEqual(['h', 'he', 'hey'])
	})

	it('stops when aborted', async () => {
		const root = stage('<button data-testid="go">Go</button>')
		const clicked = vi.fn()
		root.querySelector('button')!.addEventListener('click', clicked)
		const abort = new AbortController()
		const run = play(root, [{ wait: 50 }, { click: 'go' }], { signal: abort.signal })
		abort.abort()
		await expect(run).rejects.toBeDefined()
		expect(clicked).not.toHaveBeenCalled()
	})

	it('waits until the stage is ready before each step', async () => {
		const root = stage('<button data-testid="go">Go</button>')
		const clicked = vi.fn()
		root.querySelector('button')!.addEventListener('click', clicked)
		let open!: () => void
		const gate = new Promise<void>((r) => (open = r))
		const run = play(root, [{ click: 'go' }], {
			signal: new AbortController().signal,
			ready: () => gate,
		})
		await new Promise((r) => setTimeout(r, 30))
		expect(clicked).not.toHaveBeenCalled()
		open()
		await run
		expect(clicked).toHaveBeenCalledOnce()
	})
})
