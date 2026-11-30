import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { DemoConfig } from './config.ts'
import { demosDir } from './paths.ts'

export type Pin = keyof DemoConfig['pins']

const isCommit = (value: string) => /^[0-9a-f]{40}$/.test(value)

/** `source` with one pin of its `pins` block set to `commit`. Throws unless exactly one is found. */
export function setPin(source: string, pin: Pin, commit: string) {
	if (!isCommit(commit)) throw new Error(`Pin a full commit hash, not "${commit}"`)
	const pattern = new RegExp(`(\\b${pin}:\\s*)(['"])[0-9a-f]{40}\\2`, 'g')
	const found = source.match(pattern)?.length ?? 0
	if (found !== 1) throw new Error(`Expected one \`${pin}\` pin, found ${found}`)
	return source.replace(pattern, `$1$2${commit}$2`)
}

export function writePin(demo: DemoConfig, pin: Pin, commit: string) {
	const path = join(demosDir, demo.id, 'demo.ts')
	writeFileSync(path, setPin(readFileSync(path, 'utf8'), pin, commit))
	demo.pins[pin] = commit
}

/**
 * The commit `ref` names upstream: a branch or tag, or `HEAD` for the default branch. A full
 * hash is taken as given, since `git ls-remote` cannot look one up.
 */
export function resolveCommit(repo: string, ref = 'HEAD') {
	if (isCommit(ref)) return ref
	const result = spawnSync('git', ['ls-remote', repo, ref], { encoding: 'utf8' })
	if (result.status !== 0)
		throw new Error(`git ls-remote ${repo} ${ref} failed:\n${result.stderr}`)
	const lines = result.stdout.trim().split('\n').filter(Boolean)
	const exact =
		lines.find((l) => l.endsWith(`\t${ref}`)) ??
		lines.find((l) => l.endsWith(`\trefs/heads/${ref}`)) ??
		lines.find((l) => l.endsWith(`\trefs/tags/${ref}^{}`)) ??
		lines.find((l) => l.endsWith(`\trefs/tags/${ref}`))
	if (!exact) throw new Error(`${repo} has no ref "${ref}". Give a branch, a tag or a full hash.`)
	return exact.split('\t')[0]
}
