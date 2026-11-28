import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

import type { DemoConfig } from '../config.ts'
import { demosDir, siteDir } from '../paths.ts'
import type { GateResult, Problem } from './report.ts'

/** Inside the checkout, so bare imports from our copied files resolve from upstream's `node_modules`. */
export const gateFolder = '.emju-gate'

type Fit = { label: string; theirs: string; ours: string }

const kitDir = join(demosDir, 'kit')
const kitExports = (): Record<string, string> =>
	JSON.parse(readFileSync(join(kitDir, 'package.json'), 'utf8')).exports

const posix = (path: string) => path.split('\\').join('/')
const dotted = (path: string) => (path.startsWith('.') ? path : `./${path}`)

/**
 * A stand-in for a package that imports the package itself (to re-export the rest of it) cannot
 * be path-mapped: its own import would resolve to itself. It is checked as a fit instead.
 */
export const importsItself = (source: string, name: string) =>
	new RegExp(`from\\s+['"]${name.replace(/[/\\^$*+?.()|[\]{}]/g, '\\$&')}['"]`).test(source)

/**
 * The tsconfig the gate runs: upstream's own, with its program's files plus ours, and paths
 * that send `@upstream/…`, `@emju/demo-kit/…` and each package stand-in where the build does.
 * Paths are relative to `<checkout>/.emju-gate/`, except `extendsFrom`, which is relative to the checkout.
 */
export function gateTsconfig(opts: {
	extendsFrom: string
	upstreamFiles: string[]
	upstreamPaths?: Record<string, string[]>
	packages: Record<string, string>
	kit: Record<string, string>
}) {
	const paths: Record<string, string[]> = {
		...opts.upstreamPaths,
		'@upstream/*': ['../*'],
		...Object.fromEntries(Object.entries(opts.kit).map(([name, file]) => [name, [file]])),
		...Object.fromEntries(
			Object.entries(opts.packages).map(([name, file]) => [name, [`./demo/${file}`]])
		),
	}
	return {
		extends: `../${opts.extendsFrom}`,
		compilerOptions: {
			noEmit: true,
			composite: false,
			incremental: false,
			tsBuildInfoFile: null,
			paths,
		},
		files: [...opts.upstreamFiles, './fit.ts'],
		include: ['./demo/src'],
	}
}

/**
 * Asserts that each of our stand-ins still offers every export of what it replaces, with a type
 * that fits. Returns the file and which line checks which stand-in.
 */
export function fitFile(fits: Fit[]) {
	const lines: string[] = []
	const at: Record<number, string> = {}
	fits.forEach((fit, i) => {
		lines.push(`import type * as theirs${i} from '${fit.theirs}'`)
		lines.push(`import * as ours${i} from '${fit.ours}'`)
	})
	fits.forEach((fit, i) => {
		lines.push(`export const fit${i}: typeof theirs${i} = ours${i}`)
		at[lines.length] = fit.label
	})
	return { source: `${lines.join('\n')}\n`, at }
}

const diagnostic = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/

/** tsc's `--pretty false` output as problems, with paths in terms the owner knows. */
export function parseDiagnostics(
	output: string,
	place: (file: string, line: number) => string
): Problem[] {
	const problems: Problem[] = []
	for (const line of output.split('\n')) {
		const m = diagnostic.exec(line)
		if (m) {
			problems.push({
				where: place(m[1], Number(m[2])),
				message: `${m[4]} ${m[5]}`,
			})
		} else if (line.startsWith('  ') && problems.length) {
			problems[problems.length - 1].message += `\n${line.trimEnd()}`
		} else if (line.trim() && !problems.length && /error/i.test(line)) {
			problems.push({ where: 'tsc', message: line.trim() })
		}
	}
	return problems
}

/** Gate a: typecheck our stand-ins and entry against a checkout, under upstream's own options. */
export function typecheck(demo: DemoConfig, checkoutDir: string): GateResult {
	const started = Date.now()
	const done = (status: GateResult['status'], summary: string, problems: Problem[] = []) => ({
		status,
		summary,
		problems,
		ms: Date.now() - started,
	})
	if (!demo.build)
		return done('skip', 'A page demo: its boot script imports nothing from upstream.')

	const tsc = join(checkoutDir, 'node_modules/typescript/bin/tsc')
	if (!existsSync(tsc)) return done('fail', 'The checkout has no TypeScript of its own.')
	const extendsFrom = demo.gate?.tsconfig ?? 'tsconfig.json'
	const shown = spawnSync(process.execPath, [tsc, '--showConfig', '-p', extendsFrom], {
		cwd: checkoutDir,
		encoding: 'utf8',
	})
	if (shown.status !== 0)
		return done('fail', `tsc --showConfig -p ${extendsFrom} failed`, [
			{ where: `upstream:${extendsFrom}`, message: shown.stdout + shown.stderr },
		])
	const resolved = JSON.parse(shown.stdout) as {
		files?: string[]
		compilerOptions?: { paths?: Record<string, string[]> }
	}
	const configDir = dirname(join(checkoutDir, extendsFrom))
	const fromGate = (path: string) =>
		dotted(posix(relative(join(checkoutDir, gateFolder), resolve(configDir, path))))
	const upstreamPaths = resolved.compilerOptions?.paths
		? Object.fromEntries(
				Object.entries(resolved.compilerOptions.paths).map(([k, v]) => [k, v.map(fromGate)])
			)
		: undefined

	const here = join(demosDir, demo.id)
	const packages: Record<string, string> = {}
	const fits: Fit[] = []
	for (const [name, file] of Object.entries(demo.build.packages ?? {})) {
		if (importsItself(readFileSync(join(here, file), 'utf8'), name))
			fits.push({ label: `the stand-in for ${name}`, theirs: name, ours: `./demo/${file}` })
		else packages[name] = file
	}
	for (const [from, file] of Object.entries(demo.build.files ?? {}))
		fits.push({ label: `the stand-in for ${from}`, theirs: `../${from}`, ours: `./demo/${file}` })

	const gateDir = join(checkoutDir, gateFolder)
	rmSync(gateDir, { recursive: true, force: true })
	mkdirSync(gateDir, { recursive: true })
	cpSync(here, join(gateDir, 'demo'), { recursive: true })
	const kit = Object.fromEntries(
		Object.entries(kitExports()).map(([sub, file]) => [
			`@emju/demo-kit/${sub.replace(/^\.\//, '')}`,
			posix(relative(gateDir, join(kitDir, file))),
		])
	)
	const config = gateTsconfig({
		extendsFrom: posix(extendsFrom),
		upstreamFiles: (resolved.files ?? []).map(fromGate),
		upstreamPaths,
		packages,
		kit,
	})
	writeFileSync(join(gateDir, 'tsconfig.json'), `${JSON.stringify(config, null, '\t')}\n`)
	const fit = fitFile(fits)
	writeFileSync(join(gateDir, 'fit.ts'), fit.source)

	const result = spawnSync(
		process.execPath,
		[tsc, '-p', join(gateFolder, 'tsconfig.json'), '--pretty', 'false'],
		{ cwd: checkoutDir, encoding: 'utf8' }
	)
	const place = (file: string, line: number) => {
		const abs = resolve(checkoutDir, file)
		const inGate = relative(gateDir, abs)
		if (inGate === 'fit.ts') return fit.at[line] ?? `fit.ts:${line}`
		if (inGate.startsWith('demo/')) return `demos/${demo.id}/${inGate.slice(5)}:${line}`
		if (!relative(checkoutDir, abs).startsWith('..'))
			return `upstream:${relative(checkoutDir, abs)}:${line}`
		return `${relative(siteDir, abs)}:${line}`
	}
	const problems = parseDiagnostics(result.stdout + result.stderr, place)
	if (result.status === 0 && !problems.length)
		return done('pass', `Typechecks with upstream's ${extendsFrom} and its own TypeScript.`)
	return done(
		'fail',
		problems.length
			? `${problems.length} type error${problems.length === 1 ? '' : 's'}`
			: `tsc exited ${result.status}`,
		problems.length ? problems : [{ where: 'tsc', message: result.stdout + result.stderr }]
	)
}
