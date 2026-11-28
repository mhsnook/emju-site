import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { stages, type Stage } from './src/stages.ts'

const freePort = () =>
	new Promise<number>((done) => {
		const server = createServer().listen(0, () => {
			const { port } = server.address() as { port: number }
			server.close(() => done(port))
		})
	})

/**
 * Runs upstream's own staged demo (simulated sites, a real browser) and saves what its dashboard
 * reads, `GET /api/state`, at each checkpoint the page shows. About five minutes.
 * Set DEMOS_CHROMIUM to a Chromium binary if Playwright's own is not installed.
 */
export default async function record(opts: { checkout: string; commit: string; out: string }) {
	const { runDemo } = await import(pathToFileURL(join(opts.checkout, 'dist/demo/index.js')).href)
	const siteRequire = createRequire(join(opts.out, '../../package.json'))
	const browser = process.env.DEMOS_CHROMIUM ?? siteRequire('playwright').chromium.executablePath()
	const dir = join(opts.out, 'recording')
	mkdirSync(dir, { recursive: true })
	const port = await freePort()
	const started = Date.now()
	const demo = await runDemo({
		port,
		browser,
		quiet: true,
		checkpoint: async (name: string) => {
			if (!stages.includes(name as Stage)) return
			const state = await (await fetch(`http://127.0.0.1:${port}/api/state`)).json()
			writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(state)}\n`)
			console.log(`harness: ${name} at ${Math.round((Date.now() - started) / 1000)}s`)
		},
	})
	await demo.stop()
	writeFileSync(
		join(dir, 'about.json'),
		`${JSON.stringify({ commit: opts.commit, recordedAt: new Date().toISOString(), stages }, null, '\t')}\n`
	)
}
