import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { DemoConfig } from './config.ts'
import { cacheDir } from './paths.ts'

/**
 * A child process's environment without what the outer `pnpm` run set, so the checkout's own
 * package manager and settings apply there.
 */
function cleanEnv() {
	return Object.fromEntries(
		Object.entries(process.env).filter(([k]) => !/^(npm_|PNPM_|pnpm_)/.test(k))
	)
}

export function run(cmd: string, args: string[], cwd: string) {
	const result = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: cleanEnv() })
	if (result.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed in ${cwd}`)
}

/**
 * A checkout of the demo's repository at `commit`, with its own dependencies installed, in the
 * gitignored cache. Made once per commit.
 */
export function checkout(demo: DemoConfig, commit: string) {
	if (!/^[0-9a-f]{40}$/.test(commit))
		throw new Error(`${demo.id}: pin a full commit hash, not "${commit}"`)
	const dir = join(cacheDir, 'checkouts', demo.id, commit)
	const stamp = join(dir, '.emju-demo-ready')
	if (existsSync(stamp)) return dir
	rmSync(dir, { recursive: true, force: true })
	mkdirSync(dir, { recursive: true })
	console.log(`${demo.id}: checking out ${commit.slice(0, 7)}`)
	run('git', ['init', '--quiet'], dir)
	run('git', ['fetch', '--quiet', '--depth', '1', demo.repo, commit], dir)
	run('git', ['-c', 'advice.detachedHead=false', 'checkout', '--quiet', 'FETCH_HEAD'], dir)
	// A checkout without its own workspace file would otherwise join this site's workspace.
	const own = existsSync(join(dir, 'pnpm-workspace.yaml')) ? [] : ['--ignore-workspace']
	run('pnpm', ['install', '--frozen-lockfile', ...own, ...(demo.install ?? [])], dir)
	for (const [cmd, ...args] of demo.prepare ?? []) run(cmd, args, dir)
	writeFileSync(stamp, `${new Date().toISOString()}\n`)
	return dir
}
