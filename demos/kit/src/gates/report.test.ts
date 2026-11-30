import { describe, expect, it } from 'vitest'

import type { DemoConfig } from '../config.ts'
import { approvalBlockers, type GateResult, type Report } from './report.ts'

const a = 'a'.repeat(40)
const b = 'b'.repeat(40)
const demo = { id: 'app', pins: { published: a, proposed: b } } as DemoConfig
const gate = (status: GateResult['status']): GateResult => ({
	status,
	summary: status,
	problems: [],
	ms: 0,
})
const report = (gates: Report['gates']): Report => ({
	demo: 'app',
	published: a,
	proposed: b,
	key: 'k',
	ranAt: '',
	gates,
})

describe('approvalBlockers', () => {
	it('lets a proposal through when gates a and b passed or did not apply', () => {
		expect(
			approvalBlockers(demo, report({ types: gate('pass'), content: gate('skip') }), 'k')
		).toEqual([])
	})

	it('does not let a visual change block it', () => {
		const screens = { ...gate('fail'), shots: [] }
		expect(
			approvalBlockers(
				demo,
				report({ types: gate('pass'), content: gate('pass'), screens }),
				'k'
			)
		).toEqual([])
	})

	it('blocks on a failed or missing gate a or b', () => {
		expect(
			approvalBlockers(demo, report({ types: gate('fail'), content: gate('pass') }), 'k')
		).toEqual(['Gate a (types) failed: fail'])
		expect(approvalBlockers(demo, report({ types: gate('pass') }), 'k')).toEqual([
			'Gate b (content) has not run.',
		])
	})

	it('blocks when there is no report, or it is for another state of the demo', () => {
		expect(approvalBlockers(demo, undefined, 'k')[0]).toMatch(/No gate report/)
		expect(approvalBlockers(demo, report({}), 'other')[0]).toMatch(/earlier state/)
	})

	it('has nothing to approve when nothing is proposed', () => {
		const same = { ...demo, pins: { published: a, proposed: a } }
		expect(approvalBlockers(same, undefined, 'k')[0]).toMatch(/Nothing is proposed/)
	})
})
