#!/usr/bin/env node
// pnpm demos build [id…] [--force]   Build each demo's published pin into public/demo/<id>/
// pnpm demos checkout <id> [--proposed]   Check out a pin and print where it is
import { demos } from '../../index.ts'
import { build, buildId, builtId } from './build.ts'
import { checkout } from './checkout.ts'
import type { DemoConfig } from './config.ts'
import { writeHeaders } from './headers.ts'
import { publishedDir } from './paths.ts'

const [command, ...rest] = process.argv.slice(2)
const flags = new Set(rest.filter((a) => a.startsWith('--')))
const ids = rest.filter((a) => !a.startsWith('--'))
const all: DemoConfig[] = Object.values(demos)
const picked = ids.length
	? ids.map((id) => all.find((d) => d.id === id) ?? fail(`No demo called ${id}`))
	: all

function fail(message: string): never {
	console.error(message)
	process.exit(1)
}

if (command === 'build') {
	for (const demo of picked.filter((d) => d.build)) {
		const commit = demo.pins.published
		const out = publishedDir(demo.id)
		const id = buildId(demo, commit)
		if (!flags.has('--force') && builtId(out) === id) {
			console.log(`${demo.id}: ${id} is built`)
			continue
		}
		const dir = checkout(demo, commit)
		const started = Date.now()
		await build(demo, commit, dir, out, `/demo/${demo.id}/`, id)
		console.log(`${demo.id}: built ${id} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
	}
	writeHeaders(all)
} else if (command === 'checkout') {
	for (const demo of picked) {
		console.log(
			checkout(demo, flags.has('--proposed') ? demo.pins.proposed : demo.pins.published)
		)
	}
} else {
	fail('Usage: pnpm demos build [id…] [--force] | pnpm demos checkout <id> [--proposed]')
}
