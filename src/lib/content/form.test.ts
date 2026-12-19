import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { formFor, pruneEmpty } from './form'
import { contentTypes } from './registry'

describe('formFor', () => {
	it('moves ui hints out of the schema, through objects and arrays', () => {
		const { schema, ui } = formFor(
			z.object({
				about: z.string().meta({ title: 'About', 'ui:widget': 'textarea' }),
				ways: z.array(z.object({ text: z.string().meta({ 'ui:widget': 'textarea' }) })),
				name: z.string(),
			})
		)
		expect(ui).toEqual({
			about: { 'ui:widget': 'textarea' },
			ways: { items: { text: { 'ui:widget': 'textarea' } } },
		})
		expect(JSON.stringify(schema)).not.toContain('ui:')
		expect(schema.properties).toMatchObject({ about: { type: 'string', title: 'About' } })
	})

	it('gives a new field of a content type its own form field', () => {
		const extended = contentTypes.demo.schema.extend({
			tagline: z.string().meta({ title: 'Tagline' }),
		})
		expect(formFor(extended).schema.properties).toHaveProperty('tagline.title', 'Tagline')
	})

	it('makes the long demo fields textareas', () => {
		const { ui } = formFor(contentTypes.demo.schema)
		expect(ui).toMatchObject({
			about: { 'ui:widget': 'textarea' },
			views: { items: { caption: { 'ui:widget': 'textarea' } } },
		})
	})
})

describe('pruneEmpty', () => {
	it('drops an optional object the form left empty, so the schema accepts the document', () => {
		const sunlo = contentTypes.demo.defaults.sunlo
		const fromForm = { ...sunlo, variant: { name: undefined, on: undefined }, start: undefined }
		expect(contentTypes.demo.schema.safeParse(fromForm).success).toBe(false)
		const pruned = pruneEmpty(fromForm)
		expect(pruned).not.toHaveProperty('variant')
		expect(pruned).not.toHaveProperty('start')
		expect(contentTypes.demo.schema.safeParse(pruned).success).toBe(true)
	})

	it('keeps strings, numbers, arrays and the items in them', () => {
		expect(
			pruneEmpty({ a: '', b: 0, c: [{}, { d: undefined }, 'x'], e: { f: { g: undefined } } })
		).toEqual({ a: '', b: 0, c: [{}, {}, 'x'] })
	})
})
