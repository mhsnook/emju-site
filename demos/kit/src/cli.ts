#!/usr/bin/env node
// pnpm demos build [id…] [--force]   Build each demo's published pin into public/demo/<id>/
// pnpm demos checkout <id> [--proposed]   Check out a pin and print where it is
// pnpm demos record <id>   Record a demo's content from its published pin, into demos/<id>/
// pnpm demos propose <id> [commit]   Set the proposed pin, to upstream's latest commit by default
// pnpm demos gate [id…] [--only=types,content,screens]   Run the gates on the proposed pin
// pnpm demos approve <id>   Move the proposed pin to published, unless gate a or b failed
import { join } from 'node:path'

import { demos } from '../../index.ts'
import { build, buildId, builtId, buildPage } from './build.ts'
import { checkout } from './checkout.ts'
import type { DemoConfig } from './config.ts'
import { gate } from './gates/index.ts'
import { approvalBlockers, readReport } from './gates/report.ts'
import { writeHeaders } from './headers.ts'
import { demosDir, publishedDir } from './paths.ts'
import { resolveCommit, writePin } from './pins.ts'

const [command, ...rest] = process.argv.slice(2)
const flags = new Set(rest.filter((a) => a.startsWith('--')))
const options = new Map(
	rest
		.filter((a) => a.startsWith('--') && a.includes('='))
		.map((a) => a.slice(2).split('=', 2) as [string, string])
)
const ids = rest.filter((a) => !a.startsWith('--'))
const all: DemoConfig[] = Object.values(demos)
const named = (id: string | undefined) =>
	all.find((d) => d.id === id) ?? fail(id ? `No demo called ${id}` : 'Name a demo.')
const picked = () => (ids.length ? ids.map(named) : all)

function fail(message: string): never {
	console.error(message)
	process.exit(1)
}

if (command === 'build') {
	for (const demo of picked().filter((d) => d.build || d.page)) {
		const commit = demo.pins.published
		const out = publishedDir(demo.id)
		const id = buildId(demo, commit)
		if (!flags.has('--force') && builtId(out) === id) {
			console.log(`${demo.id}: ${id} is built`)
			continue
		}
		const dir = checkout(demo, commit)
		const started = Date.now()
		await (demo.page ? buildPage : build)(demo, commit, dir, out, `/demo/${demo.id}/`, id)
		console.log(`${demo.id}: built ${id} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
	}
	writeHeaders(all)
} else if (command === 'record') {
	for (const demo of picked().filter((d) => d.record)) {
		const dir = checkout(demo, demo.pins.published)
		const { default: record } = await import(join(demosDir, demo.id, demo.record!))
		await record({ checkout: dir, commit: demo.pins.published, out: join(demosDir, demo.id) })
	}
} else if (command === 'checkout') {
	for (const demo of picked()) {
		console.log(
			checkout(demo, flags.has('--proposed') ? demo.pins.proposed : demo.pins.published)
		)
	}
} else if (command === 'propose') {
	const [id, ref] = ids
	const demo = named(id)
	const commit = resolveCommit(demo.repo, ref ?? 'HEAD')
	const before = demo.pins.proposed
	if (commit !== before) writePin(demo, 'proposed', commit)
	if (commit === demo.pins.published)
		console.log(`${id}: ${commit.slice(0, 7)} is the published commit, so nothing is proposed`)
	else {
		const replaced =
			before !== demo.pins.published && before !== commit
				? `, replacing ${before.slice(0, 7)}, which was never approved`
				: ''
		console.log(`${id}: proposed ${commit.slice(0, 7)}${replaced}`)
	}
} else if (command === 'gate') {
	const only = options.get('only')?.split(',')
	for (const demo of picked()) await gate(demo, only)
} else if (command === 'approve') {
	const [id] = ids
	const demo = named(id)
	const { proposed } = demo.pins
	const blockers = approvalBlockers(demo, readReport(demo.id, proposed), buildId(demo, proposed))
	if (blockers.length) fail(`${id}: not approved.\n${blockers.map((b) => `  ${b}`).join('\n')}`)
	writePin(demo, 'published', proposed)
	console.log(
		`${id}: published ${proposed.slice(0, 7)}. \`pnpm demos build ${id}\` builds it; commit demos/${id}/demo.ts and the screenshots.`
	)
} else {
	fail(
		[
			'Usage:',
			'  pnpm demos build [id…] [--force]',
			'  pnpm demos record <id>',
			'  pnpm demos checkout <id> [--proposed]',
			'  pnpm demos propose <id> [commit]',
			'  pnpm demos gate [id…] [--only=types,content,screens]',
			'  pnpm demos approve <id>',
		].join('\n')
	)
}
