import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { formFor } from './form'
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
