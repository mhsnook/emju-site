import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { frameDocuments } from './build.ts'
import type { DemoConfig } from './config.ts'
import { siteDir } from './paths.ts'
import { policy } from './policy.ts'

const start = '# demos: written by `pnpm demos build` from each frame policy'
const end = '# demos: end'

/**
 * Cloudflare serves `public/_headers` with the static files it names. Each demo's frame gets its
 * policy as a header, as well as in the `<meta>` the dev server relies on, and may only be framed
 * by the site itself. Only the marked block is rewritten; the rest of the file is the site's own.
 */
export function writeHeaders(demos: DemoConfig[]) {
	const path = join(siteDir, 'public/_headers')
	const rules = demos.flatMap((demo) =>
		(demo.page ? ([['frame', demo.frame]] as const) : frameDocuments(demo)).map(([name, frame]) =>
			[
				`/demo/${demo.id}/${name}.html`,
				`  Content-Security-Policy: ${policy(frame)}; frame-ancestors 'self'`,
				`  X-Content-Type-Options: nosniff`,
			].join('\n')
		)
	)
	const block = [start, ...rules, end].join('\n\n')
	const before = existsSync(path) ? readFileSync(path, 'utf8') : ''
	const at = before.indexOf(start)
	const until = before.indexOf(end)
	const next =
		at >= 0 && until > at
			? before.slice(0, at) + block + before.slice(until + end.length)
			: `${before.trimEnd()}${before.trim() ? '\n\n' : ''}${block}\n`
	if (next !== before) writeFileSync(path, next)
}
