import { join, relative } from 'node:path'

import { buildId } from '../build.ts'
import { checkout } from '../checkout.ts'
import type { DemoConfig } from '../config.ts'
import { siteDir } from '../paths.ts'
import {
	formatGate,
	gateNames,
	readReport,
	writeReport,
	type GateName,
	type Report,
} from './report.ts'
import { typecheck } from './types.ts'

/**
 * Runs the gates on a demo's proposed pin and writes the report. Gates left out by `only` keep
 * their earlier result, if the report is for the same state of the demo.
 */
export async function gate(demo: DemoConfig, only?: string[]) {
	const { published, proposed } = demo.pins
	const key = buildId(demo, proposed)
	const earlier = readReport(demo.id, proposed)
	const report: Report = {
		demo: demo.id,
		published,
		proposed,
		key,
		ranAt: new Date().toISOString(),
		gates: earlier?.key === key && earlier.published === published ? earlier.gates : {},
	}
	const wanted = (name: GateName) => !only || only.includes(name)
	for (const name of only ?? []) {
		if (!(name in gateNames)) throw new Error(`No gate called ${name}`)
	}
	console.log(
		`${demo.id}: gating ${proposed.slice(0, 7)}${proposed === published ? ' (the published commit)' : ` against published ${published.slice(0, 7)}`}`
	)
	const dir = checkout(demo, proposed)
	if (wanted('types')) {
		report.gates.types = typecheck(demo, dir)
		console.log(formatGate('types', report.gates.types))
	}
	const out = writeReport(report)
	console.log(`${demo.id}: report in ${relative(siteDir, join(out, 'report.json'))}`)
	return report
}
