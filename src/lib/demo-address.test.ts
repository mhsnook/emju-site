import { describe, expect, it } from 'vitest'

import { demoAddress } from './demo-address'

const ids = ['sporelight', 'rsvp-reader', 'pomoduo'] as const

describe('demoAddress', () => {
	it('reads a path under /demos', () => {
		expect(demoAddress('pomoduo/2', ids)).toEqual({ demo: 'pomoduo', view: 2 })
		expect(demoAddress('pomoduo/', ids)).toEqual({ demo: 'pomoduo', view: undefined })
		expect(demoAddress('rsvp-reader/3', ids)).toEqual({ demo: 'rsvp-reader', view: 3 })
	})

	it('reads a hash', () => {
		expect(demoAddress('#sporelight-2', ids)).toEqual({ demo: 'sporelight', view: 2 })
		expect(demoAddress('#rsvp-reader', ids)).toEqual({ demo: 'rsvp-reader', view: undefined })
		expect(demoAddress('#rsvp-reader-2', ids)).toEqual({ demo: 'rsvp-reader', view: 2 })
	})

	it('treats view 1 as the default', () => {
		expect(demoAddress('pomoduo/1', ids)).toEqual({ demo: 'pomoduo', view: undefined })
	})

	it('ignores apps it does not know', () => {
		expect(demoAddress('nope/2', ids)).toEqual({})
		expect(demoAddress('', ids)).toEqual({})
		expect(demoAddress('#main-content', ids)).toEqual({})
	})
})
