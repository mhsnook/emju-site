import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { DemoConfig, FrameConfig } from './config.ts'
import { demosDir, siteDir } from './paths.ts'
import { policy } from './policy.ts'

type Manifest = Record<
	string,
	{ file: string; name?: string; css?: string[]; isEntry?: boolean; imports?: string[] }
>
type Resolver = {
	resolve(source: string, importer?: string, options?: object): Promise<{ id: string } | null>
}

const files = (dir: string): string[] =>
	readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		return statSync(path).isDirectory() ? files(path) : [path]
	})

/** Changes when the commit, the demo's own files or the kit do: the cache key for a build. */
export function buildId(demo: DemoConfig, commit: string) {
	const hash = createHash('sha256').update(commit)
	for (const file of [
		...files(join(demosDir, demo.id)),
		...files(join(demosDir, 'kit/src')),
	].sort()) {
		hash.update(relative(demosDir, file)).update(readFileSync(file))
	}
	return `${commit.slice(0, 7)}-${hash.digest('hex').slice(0, 10)}`
}

export function builtId(outDir: string): string | undefined {
	const path = join(outDir, 'build.json')
	return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).id : undefined
}

/**
 * Builds a demo with the checkout's own Vite and plugins, with the checkout as Vite's root, so it
 * keeps its own lockfile and versions. Our stand-ins replace named upstream files or packages;
 * a stand-in's own imports resolve from the checkout's `node_modules`, and `@upstream/…` names a
 * file in the checkout.
 */
export async function build(
	demo: DemoConfig,
	commit: string,
	checkoutDir: string,
	outDir: string,
	base: string,
	id: string
) {
	if (!demo.build) throw new Error(`${demo.id} has no build`)
	const here = join(demosDir, demo.id)
	const upstreamRequire = createRequire(join(checkoutDir, 'package.json'))
	const load = async (name: string) => import(pathToFileURL(upstreamRequire.resolve(name)).href)
	const vite = await load('vite')

	// One at a time: Node 22 fails to link a module two concurrent imports both require().
	const plugins: unknown[] = []
	for (const spec of demo.build.plugins) {
		const {
			from,
			export: name = 'default',
			options,
		} = typeof spec === 'string' ? { from: spec } : spec
		const mod = await load(from)
		const factory = mod[name] ?? mod.default?.[name] ?? mod.default
		plugins.push(options === undefined ? factory() : factory(options))
	}

	const entry = resolve(here, demo.build.entry)
	const packages = Object.fromEntries(
		Object.entries(demo.build.packages ?? {}).map(([name, file]) => [name, resolve(here, file)])
	)
	const swaps = new Map(
		Object.entries(demo.build.files ?? {}).map(([from, to]) => [
			join(checkoutDir, from),
			resolve(here, to),
		])
	)
	const upstreamMain = join(checkoutDir, 'src/main.tsx')
	const kitImporter = join(siteDir, 'package.json')

	const replace = {
		name: 'emju-demo-stand-ins',
		enforce: 'pre' as const,
		async resolveId(
			this: Resolver,
			source: string,
			importer: string | undefined,
			options: object
		) {
			const opts = { ...options, skipSelf: true }
			if (packages[source] && importer !== packages[source]) return packages[source]
			if (source.startsWith('@upstream/'))
				return this.resolve(join(checkoutDir, source.slice(10)), importer, opts)
			if (source.startsWith('@emju/demo-kit')) return this.resolve(source, kitImporter, opts)
			const bareFromUs =
				importer?.startsWith(here) && !source.startsWith('.') && !source.startsWith('/')
			const resolved = await this.resolve(source, bareFromUs ? upstreamMain : importer, opts)
			if (resolved && swaps.has(resolved.id) && importer !== swaps.get(resolved.id))
				return swaps.get(resolved.id)
			return resolved
		},
	}

	const output = {
		entryFileNames: 'assets/[name]-[hash].js',
		chunkFileNames: 'assets/[name]-[hash].js',
		assetFileNames: 'assets/[name]-[hash][extname]',
	}
	// Module scripts run in document order, and a chunk an entry imports runs before the entry's
	// own body. So the guards and the boot modules are entries of their own, loaded first; the
	// app's shared chunks would otherwise run before them.
	const input = {
		runtime: join(demosDir, 'kit/src/frame/index.ts'),
		...(demo.build.boot ? { boot: resolve(here, demo.build.boot) } : {}),
		demo: entry,
		...Object.fromEntries(
			Object.entries(demo.build.documents ?? {}).map(([name, file]) => [
				name,
				resolve(here, file),
			])
		),
	}
	const bundlerOptions = { input, preserveEntrySignatures: 'exports-only', output }
	const cwd = process.cwd()
	// Some plugins (the router's generator among them) resolve their paths against the working directory.
	process.chdir(checkoutDir)
	try {
		await vite.build({
			configFile: false,
			root: checkoutDir,
			base,
			mode: 'production',
			publicDir: false,
			logLevel: 'warn',
			resolve: { tsconfigPaths: true },
			plugins: [replace, ...plugins],
			build: {
				outDir,
				emptyOutDir: true,
				manifest: true,
				chunkSizeWarningLimit: 4096,
				...(Number(vite.version.split('.')[0]) >= 8
					? { rolldownOptions: bundlerOptions }
					: { rollupOptions: bundlerOptions }),
			},
		})
	} finally {
		process.chdir(cwd)
	}

	const manifest: Manifest = JSON.parse(readFileSync(join(outDir, '.vite/manifest.json'), 'utf8'))
	const entryOf = (name: string) => {
		const key = Object.keys(manifest).find(
			(k) => manifest[k].isEntry && manifest[k].name === name
		)
		if (!key) throw new Error(`${demo.id}: the build has no ${name} entry`)
		return key
	}
	const first = ['runtime', ...(demo.build.boot ? ['boot'] : [])]
	const write = (file: string, own: string, frame: FrameConfig) => {
		const entries = [...first, own].map(entryOf)
		const css = new Set<string>()
		const preload = new Set<string>()
		const collect = (key: string, seen = new Set<string>()) => {
			if (seen.has(key)) return
			seen.add(key)
			manifest[key].css?.forEach((f) => css.add(f))
			manifest[key].imports?.forEach((k) => {
				preload.add(manifest[k].file)
				collect(k, seen)
			})
		}
		entries.forEach((key) => collect(key))
		const scripts = entries.map((key) => manifest[key].file)
		writeFileSync(join(outDir, file), frameDocument(frame, base, scripts, [...css], [...preload]))
	}
	for (const [name, frame] of frameDocuments(demo)) {
		const document = name.startsWith('frame') ? 'demo' : name
		write(`${name}.html`, document, frame)
	}
	writeFileSync(
		join(outDir, 'build.json'),
		JSON.stringify({ id, demo: demo.id, commit, builtAt: new Date().toISOString() }, null, '\t')
	)
}

const escapeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** Every frame document a demo is served as, by file name, with the settings it is written with. */
export function frameDocuments(demo: DemoConfig): [string, FrameConfig][] {
	const variants = Object.entries(demo.variants ?? {}).map(
		([name, over]): [string, FrameConfig] => [`frame-${name}`, layer(demo.frame, over)]
	)
	const documents = Object.keys(demo.build?.documents ?? {}).map((name): [string, FrameConfig] => [
		name,
		demo.frame,
	])
	return [['frame', demo.frame], ...variants, ...documents]
}

function layer(frame: FrameConfig, over: Partial<FrameConfig>): FrameConfig {
	const allow = { ...frame.allow }
	for (const [directive, sources] of Object.entries(over.allow ?? {})) {
		const key = directive as keyof typeof allow
		allow[key] = [...(allow[key] ?? []), ...(sources ?? [])]
	}
	return { ...frame, ...over, allow }
}

function frameDocument(
	frame: FrameConfig,
	base: string,
	scripts: string[],
	css: string[],
	preload: string[]
) {
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${escapeAttr(policy(frame))}">
<title>${escapeAttr(frame.title).replace(/</g, '&lt;')}</title>
<script type="application/json" id="demo-config">${escapeJson(frame)}</script>
${css.map((file) => `<link rel="stylesheet" href="${base}${file}">`).join('\n')}
${preload.map((file) => `<link rel="modulepreload" href="${base}${file}">`).join('\n')}
${scripts.map((file) => `<script type="module" src="${base}${file}"></script>`).join('\n')}
</head>
<body><div id="root"></div></body>
</html>
`
}

/**
 * Builds a demo whose frame is one of upstream's own HTML documents. Its inline scripts run as
 * the document is parsed, before any module script, so our boot module is bundled as a classic
 * script (with this site's Vite: there is no app to build upstream) and placed first in `<head>`.
 */
export async function buildPage(
	demo: DemoConfig,
	commit: string,
	checkoutDir: string,
	outDir: string,
	base: string,
	id: string
) {
	if (!demo.page) throw new Error(`${demo.id} has no page`)
	const siteRequire = createRequire(join(siteDir, 'package.json'))
	const vite = await import(pathToFileURL(siteRequire.resolve('vite')).href)
	const boot = resolve(demosDir, demo.id, demo.page.boot)
	const bundlerOptions = {
		input: { boot },
		output: { format: 'iife', entryFileNames: 'assets/[name]-[hash].js' },
	}
	await vite.build({
		configFile: false,
		root: join(demosDir, demo.id),
		base,
		mode: 'production',
		publicDir: false,
		logLevel: 'warn',
		build: {
			outDir,
			emptyOutDir: true,
			manifest: true,
			...(Number(vite.version.split('.')[0]) >= 8
				? { rolldownOptions: bundlerOptions }
				: { rollupOptions: bundlerOptions }),
		},
	})
	const manifest: Manifest = JSON.parse(readFileSync(join(outDir, '.vite/manifest.json'), 'utf8'))
	const script = Object.values(manifest).find((chunk) => chunk.isEntry)?.file
	if (!script) throw new Error(`${demo.id}: the boot build has no entry`)

	const html = readFileSync(join(checkoutDir, demo.page.from), 'utf8')
	const head = /<head[^>]*>/i.exec(html)
	if (!head) throw new Error(`${demo.id}: ${demo.page.from} has no <head>`)
	const ours = `
<meta http-equiv="Content-Security-Policy" content="${escapeAttr(policy(demo.frame))}">
<script type="application/json" id="demo-config">${escapeJson(demo.frame)}</script>
<script src="${base}${script}"></script>`
	const at = head.index + head[0].length
	writeFileSync(join(outDir, 'frame.html'), html.slice(0, at) + ours + html.slice(at))
	writeFileSync(
		join(outDir, 'build.json'),
		JSON.stringify({ id, demo: demo.id, commit, builtAt: new Date().toISOString() }, null, '\t')
	)
}
