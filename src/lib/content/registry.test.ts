import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { demoCopy } from '../../content/demos'
import { demoIds } from './demos'
import { contentTypes, hasSlug, isCollection } from './registry'

describe('content types', () => {
	it.each(Object.entries(contentTypes))('every %s default fits its schema', (_, type) => {
		for (const data of Object.values(type.defaults)) {
			expect(type.schema.safeParse(data).error?.issues).toBeUndefined()
		}
	})

	it('has one demo document per app, in the page order', () => {
		expect(Object.keys(contentTypes.demo.defaults)).toEqual(demoCopy.map((d) => d.id))
		expect([...demoIds].sort()).toEqual(demoCopy.map((d) => d.id).sort())
	})

	it.each(Object.entries(contentTypes))(
		'%s turns into a JSON schema a form can use',
		(_, type) => {
			const json = z.toJSONSchema(type.schema, { target: 'draft-07', io: 'input' })
			expect(json.type).toBe('object')
			expect(json.properties).toBeDefined()
		}
	)

	it('knows its collections and slugs', () => {
		expect(isCollection('demo')).toBe(true)
		expect(isCollection('toString')).toBe(false)
		expect(hasSlug('demo', 'sporelight')).toBe(true)
		expect(hasSlug('demo', 'nope')).toBe(false)
		expect(hasSlug('demos-page', 'page')).toBe(true)
	})
})

describe('demo copy schema', () => {
	const sporelight = contentTypes.demo.defaults.sporelight

	it('refuses an empty name and a link that is not a URL', () => {
		const parsed = contentTypes.demo.schema.safeParse({
			...sporelight,
			name: '',
			links: [{ label: 'Open', href: 'not a url' }],
		})
		expect(parsed.success).toBe(false)
		expect(parsed.error?.issues.map((i) => i.path.join('.'))).toEqual(['name', 'links.0.href'])
	})

	it('takes only http and https links, in the form and on the server', () => {
		const link = (href: string) => ({ ...sporelight, links: [{ label: 'Open', href }] })
		expect(contentTypes.demo.schema.safeParse(link('https://sporelight.emju.in')).success).toBe(
			true
		)
		for (const href of ['javascript:alert(1)', 'data:text/html,hi', 'mailto:a@b.c']) {
			expect(contentTypes.demo.schema.safeParse(link(href)).success).toBe(false)
		}
		const json = z.toJSONSchema(contentTypes.demo.schema, { target: 'draft-07', io: 'input' })
		expect(json).toHaveProperty('properties.links.items.properties.href.pattern', '^https?://')
	})

	it('needs at least one view', () => {
		expect(contentTypes.demo.schema.safeParse({ ...sporelight, views: [] }).success).toBe(false)
	})

	it('drops fields it does not know', () => {
		const parsed = contentTypes.demo.schema.parse({ ...sporelight, id: 'sporelight', extra: 1 })
		expect(parsed).not.toHaveProperty('extra')
		expect(parsed).not.toHaveProperty('id')
	})
})
