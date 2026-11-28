import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { DemoConfig } from './config.ts'
import { siteDir } from './paths.ts'
import { policy } from './policy.ts'

/**
 * Cloudflare serves `public/_headers` with the static files it names. Each demo's frame gets its
 * policy as a header, as well as in the `<meta>` the dev server relies on, and may only be framed
 * by the site itself.
 */
export function writeHeaders(demos: DemoConfig[]) {
	const rules = demos.map((demo) =>
		[
			`/demo/${demo.id}/*`,
			`  Content-Security-Policy: ${policy(demo.frame)}; frame-ancestors 'self'`,
			`  X-Content-Type-Options: nosniff`,
		].join('\n')
	)
	writeFileSync(
		join(siteDir, 'public/_headers'),
		`# Written by \`pnpm demos build\` from each demo's frame policy.\n\n${rules.join('\n\n')}\n`
	)
}
