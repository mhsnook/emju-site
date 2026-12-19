import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { check, resolve, sinceUnpublished } from './resolve'

const schema = z.object({ name: z.string().min(1), count: z.number().optional() })
const fallback = { name: 'from code' }

describe('resolve', () => {
	it('serves the code default when nothing is stored', () => {
		expect(resolve(schema, fallback, [])).toEqual({ data: fallback, source: 'default' })
	})

	it('serves the newest stored version when it fits', () => {
		expect(resolve(schema, fallback, [{ name: 'new' }, { name: 'old' }])).toEqual({
			data: { name: 'new' },
			source: 'stored',
		})
	})

	it('serves the last version that fits, and says why the newest did not', () => {
		const result = resolve(schema, fallback, [{ title: 'renamed field' }, { name: 'old' }])
		expect(result.data).toEqual({ name: 'old' })
		expect(result.source).toBe('earlier')
		expect(result.issues?.[0]?.path).toEqual(['name'])
	})

	it('falls back to the code when no stored version fits', () => {
		const result = resolve(schema, fallback, [{ name: 1 }, null, 'text'])
		expect(result.source).toBe('default')
		expect(result.data).toBe(fallback)
		expect(result.issues).toHaveLength(1)
	})

	it('serves what the schema made of the stored version', () => {
		expect(resolve(schema, fallback, [{ name: 'a', stray: true }]).data).toEqual({ name: 'a' })
	})
})

describe('check', () => {
	it('lists each issue with its path', () => {
		expect(check(schema, { name: '', count: 'x' })).toEqual([
			{ path: ['name'], message: expect.any(String) },
			{ path: ['count'], message: expect.any(String) },
		])
		expect(check(schema, { name: 'ok' })).toEqual([])
	})
})

describe('sinceUnpublished', () => {
	it('stops at the most recent unpublish', () => {
		expect(
			sinceUnpublished([
				{ status: 'published', data: 'B2' },
				{ status: 'published', data: 'B1' },
				{ status: 'archived', data: 'A' },
				{ status: 'published', data: 'A' },
			])
		).toEqual(['B2', 'B1'])
	})

	it('serves nothing earlier when the newest revision is an unpublish', () => {
		expect(
			sinceUnpublished([
				{ status: 'archived', data: 'A' },
				{ status: 'published', data: 'A' },
			])
		).toEqual([])
	})
})
