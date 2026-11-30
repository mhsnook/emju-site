#!/usr/bin/env node
// pnpm vignettes:upstream   Report which copied vignette files have changed upstream since their copy.
//
// Each copied file names its sources in lines like
//   // Upstream: mhsnook/sunlo src/lib/review-sounds.ts @ <full commit>
// This fetches each repository into the gitignored cache and compares that commit with the
// default branch, path by path. It only reports; re-syncing a copy is done by hand.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { cacheDir, siteDir } from './kit/src/paths.ts'

const root = join(siteDir, 'src/components/demos/vignettes')
const line = /Upstream: ([\w.-]+\/[\w.-]+) (\S+) @ ([0-9a-f]{40})/g

const walk = (dir: string): string[] =>
	readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		return statSync(path).isDirectory() ? walk(path) : [path]
	})

type Source = { copy: string; repo: string; path: string; commit: string }
const sources: Source[] = walk(root).flatMap((file) =>
	[...readFileSync(file, 'utf8').matchAll(line)].map(([, repo, path, commit]) => ({
		copy: relative(siteDir, file),
		repo,
		path,
		commit,
	}))
)

const git = (cwd: string, ...args: string[]) => {
	const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
	return { ok: result.status === 0, out: result.stdout.trim(), err: result.stderr.trim() }
}

let changed = 0
for (const repo of [...new Set(sources.map((s) => s.repo))]) {
	const dir = join(cacheDir, 'upstream', repo)
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true })
		const cloned = git(
			dir,
			'clone',
			'--quiet',
			'--filter=blob:none',
			'--no-checkout',
			`https://github.com/${repo}.git`,
			'.'
		)
		if (!cloned.ok) throw new Error(`Could not clone ${repo}: ${cloned.err}`)
	} else {
		const fetched = git(dir, 'fetch', '--quiet', 'origin')
		if (!fetched.ok) throw new Error(`Could not fetch ${repo}: ${fetched.err}`)
	}
	const head = git(dir, 'rev-parse', '--short', 'origin/HEAD').out
	console.log(`\n${repo} (default branch at ${head})`)
	for (const s of sources.filter((x) => x.repo === repo)) {
		const log = git(dir, 'log', '--oneline', `${s.commit}..origin/HEAD`, '--', s.path)
		if (!log.ok) {
			console.log(`  ?  ${s.path} (${log.err})`)
			continue
		}
		const label = `${s.path} → ${s.copy}`
		if (!log.out) console.log(`  =  ${label}`)
		else {
			changed++
			console.log(`  ≠  ${label}`)
			for (const commit of log.out.split('\n')) console.log(`       ${commit}`)
		}
	}
}
console.log(
	changed ? `\n${changed} copied source(s) changed upstream.` : '\nEvery copy is current.'
)
