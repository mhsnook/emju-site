import { describe, expect, it } from 'vitest'

import { resolveCommit, setPin } from './pins.ts'

const a = 'a'.repeat(40)
const b = 'b'.repeat(40)
const source = `export default {
	pins: {
		published: '${a}',
		proposed: '${a}',
	},
}`

describe('setPin', () => {
	it('changes only the pin it names', () => {
		const next = setPin(source, 'proposed', b)
		expect(next).toContain(`published: '${a}'`)
		expect(next).toContain(`proposed: '${b}'`)
		expect(setPin(next, 'published', b)).toContain(`published: '${b}'`)
	})

	it('refuses anything but a full hash', () => {
		expect(() => setPin(source, 'proposed', 'main')).toThrow(/full commit hash/)
		expect(() => setPin(source, 'proposed', b.slice(0, 7))).toThrow(/full commit hash/)
	})

	it('refuses a file where the pin is missing or written twice', () => {
		expect(() => setPin('export default {}', 'proposed', b)).toThrow(/found 0/)
		expect(() => setPin(`${source}\n// proposed: '${a}'`, 'proposed', b)).toThrow(/found 2/)
	})
})

describe('resolveCommit', () => {
	it('takes a full hash as given, without asking upstream', () => {
		expect(resolveCommit('https://example.invalid/none', b)).toBe(b)
	})
})
