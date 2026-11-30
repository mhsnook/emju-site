import { describe, expect, it } from 'vitest'

import { fitFile, gateTsconfig, importsItself, parseDiagnostics } from './types.ts'

describe('gateTsconfig', () => {
	const config = gateTsconfig({
		extendsFrom: 'tsconfig.app.json',
		upstreamFiles: ['../src/main.tsx'],
		upstreamPaths: { '~/*': ['../src/*'] },
		packages: { 'better-auth/react': 'src/better-auth-react.ts' },
		kit: { '@emju/demo-kit/frame': '../../kit/src/frame/index.ts' },
	})

	it("extends upstream's own config and keeps its program", () => {
		expect(config.extends).toBe('../tsconfig.app.json')
		expect(config.files).toEqual(['../src/main.tsx', './fit.ts'])
		expect(config.include).toEqual(['./demo/src'])
	})

	it('sends names where the build sends them, keeping upstream paths', () => {
		expect(config.compilerOptions.paths).toEqual({
			'~/*': ['../src/*'],
			'@upstream/*': ['../*'],
			'@emju/demo-kit/frame': ['../../kit/src/frame/index.ts'],
			'better-auth/react': ['./demo/src/better-auth-react.ts'],
		})
	})
})

describe('importsItself', () => {
	it('spots a stand-in that re-exports the package it stands in for', () => {
		expect(importsItself("export * from 'party-db/client'", 'party-db/client')).toBe(true)
		expect(importsItself('import type { T } from "party-db/client"', 'party-db/client')).toBe(
			true
		)
		expect(importsItself("export * from 'party-db/client-extra'", 'party-db/client')).toBe(false)
		expect(importsItself('export const createAuthClient = () => ({})', 'better-auth/react')).toBe(
			false
		)
	})
})

describe('fitFile', () => {
	it('checks each stand-in against what it replaces, and knows which line is which', () => {
		const { source, at } = fitFile([
			{
				label: 'the stand-in for src/lib/db.ts',
				theirs: '../src/lib/db.ts',
				ours: './demo/src/db.ts',
			},
		])
		const lines = source.trim().split('\n')
		expect(lines).toEqual([
			"import type * as theirs0 from '../src/lib/db.ts'",
			"import * as ours0 from './demo/src/db.ts'",
			'export const fit0: typeof theirs0 = ours0',
		])
		expect(at[3]).toBe('the stand-in for src/lib/db.ts')
	})
})

describe('parseDiagnostics', () => {
	it('reads tsc errors, with their continuation lines, in terms of where they are', () => {
		const output = [
			'src/lib/auth.ts(9,44): error TS2554: Expected 0 arguments, but got 1.',
			".emju-gate/fit.ts(3,14): error TS2741: Property 'db' is missing in type 'X' but required in type 'Y'.",
			"  'db' is declared here.",
		].join('\n')
		const problems = parseDiagnostics(output, (file, line) => `${file}:${line}`)
		expect(problems).toEqual([
			{ where: 'src/lib/auth.ts:9', message: 'TS2554 Expected 0 arguments, but got 1.' },
			{
				where: '.emju-gate/fit.ts:3',
				message:
					"TS2741 Property 'db' is missing in type 'X' but required in type 'Y'.\n  'db' is declared here.",
			},
		])
	})

	it('keeps a failure that is not a diagnostic', () => {
		expect(parseDiagnostics('error TS5083: Cannot read file', () => '')).toEqual([
			{ where: 'tsc', message: 'error TS5083: Cannot read file' },
		])
	})
})
