import { describe, expect, it } from 'vitest'

import { policy } from './policy.ts'

const directives = (p: string) => Object.fromEntries(p.split('; ').map((d) => [d.split(' ')[0], d]))

describe('policy', () => {
	it('keeps a frame off the network and away from workers', () => {
		const d = directives(policy({}))
		expect(d['default-src']).toBe(`default-src 'none'`)
		expect(d['connect-src']).toBe(`connect-src 'none'`)
		expect(d['worker-src']).toBe(`worker-src 'none'`)
		expect(d['frame-src']).toBe(`frame-src 'none'`)
		expect(d['script-src']).toBe(`script-src 'self'`)
	})

	it('allows inline scripts only when asked', () => {
		expect(directives(policy({ inlineScripts: true }))['script-src']).toBe(
			`script-src 'self' 'unsafe-inline'`
		)
	})

	it('adds sources a demo names, and replaces none for frames', () => {
		const d = directives(
			policy({
				allow: {
					'script-src': ['https://www.youtube.com'],
					'frame-src': ['https://www.youtube-nocookie.com'],
				},
			})
		)
		expect(d['script-src']).toBe(`script-src 'self' https://www.youtube.com`)
		expect(d['frame-src']).toBe(`frame-src https://www.youtube-nocookie.com`)
		expect(d['connect-src']).toBe(`connect-src 'none'`)
	})
})

describe('policy pass', () => {
	it('opens connect-src only to the origins a frame lets through', () => {
		const d = directives(
			policy({ pass: ['https://www.youtube.com/oembed', 'https://www.youtube.com/other'] })
		)
		expect(d['connect-src']).toBe('connect-src https://www.youtube.com')
	})
})
