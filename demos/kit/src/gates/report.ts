import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { DemoConfig } from '../config.ts'
import { cacheDir } from '../paths.ts'

export type Problem = {
	/** A file and line (`demos/<id>/…`, `upstream:…`, `kit:…`), a view, or a collection. */
	where: string
	message: string
}

export type GateResult = {
	status: 'pass' | 'fail' | 'skip'
	summary: string
	problems: Problem[]
	ms: number
}

export type Shot = {
	view: string
	label: string
	/** Paths relative to the report's folder. */
	published?: string
	proposed?: string
	diff?: string
	/** Share of pixels that differ, 0 to 1. Absent when either side has no screenshot. */
	changed?: number
	size?: { published?: [number, number]; proposed?: [number, number] }
}

export type Report = {
	demo: string
	published: string
	proposed: string
	/** `buildId` of the proposed pin when the gates ran. A changed stand-in or kit makes it stale. */
	key: string
	ranAt: string
	gates: {
		types?: GateResult
		content?: GateResult
		screens?: GateResult & { shots: Shot[] }
	}
}

export const gateNames = { types: 'a', content: 'b', screens: 'c' } as const
export type GateName = keyof typeof gateNames

export const gatesDir = join(cacheDir, 'gates')
export const reportDir = (id: string, commit: string) => join(gatesDir, id, commit)

export function readReport(id: string, commit: string): Report | undefined {
	const path = join(reportDir(id, commit), 'report.json')
	return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined
}

export function writeReport(report: Report) {
	const dir = reportDir(report.demo, report.proposed)
	mkdirSync(dir, { recursive: true })
	writeFileSync(join(dir, 'report.json'), `${JSON.stringify(report, null, '\t')}\n`)
	return dir
}

/**
 * Why the proposed pin may not be approved, or nothing when it may. A visual difference never
 * blocks: that is the owner's call.
 */
export function approvalBlockers(demo: DemoConfig, report: Report | undefined, key: string) {
	const { published, proposed } = demo.pins
	if (proposed === published) return ['Nothing is proposed: `proposed` is the published commit.']
	if (!report)
		return [`No gate report for ${proposed.slice(0, 7)}. Run \`pnpm demos gate ${demo.id}\`.`]
	if (report.key !== key)
		return [
			`The report is for an earlier state of demos/${demo.id} or the kit. Run \`pnpm demos gate ${demo.id}\` again.`,
		]
	const blockers: string[] = []
	for (const name of ['types', 'content'] as const) {
		const gate = report.gates[name]
		if (!gate) blockers.push(`Gate ${gateNames[name]} (${name}) has not run.`)
		else if (gate.status === 'fail')
			blockers.push(`Gate ${gateNames[name]} (${name}) failed: ${gate.summary}`)
	}
	return blockers
}

export function formatGate(name: GateName, gate: GateResult, limit = 20) {
	const head = `gate ${gateNames[name]} (${name}): ${gate.status} — ${gate.summary} (${(gate.ms / 1000).toFixed(1)}s)`
	const lines = gate.problems.slice(0, limit).map((p) => `  ${p.where}: ${p.message}`)
	const more = gate.problems.length > limit ? [`  …and ${gate.problems.length - limit} more`] : []
	return [head, ...lines, ...more].join('\n')
}
