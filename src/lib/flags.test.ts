import { describe, expect, it } from 'vitest'

import { evaluateFlags, flagDefaults, type BooleanFlags } from './flags'

const binding = (answer: (key: string, context?: Record<string, string>) => boolean | Error) =>
	({
		async getBooleanValue(key, _fallback, context) {
			const value = answer(key, context)
			if (value instanceof Error) throw value
			return value
		},
	}) satisfies BooleanFlags

describe('evaluateFlags', () => {
	it('uses the defaults when there is no binding', async () => {
		expect(await evaluateFlags(undefined)).toEqual(flagDefaults)
	})

	it('reads each flag by its Flagship key', async () => {
		expect(await evaluateFlags(binding((key) => key === 'demos-page'))).toEqual({
			demosPage: true,
		})
	})

	it('hands the preview cookie to Flagship as context', async () => {
		const flags = binding((_key, context) => context?.preview === 'owner')
		expect(await evaluateFlags(flags, { preview: 'owner' })).toEqual({ demosPage: true })
		expect(await evaluateFlags(flags, {})).toEqual({ demosPage: false })
	})

	it('falls back to the default when Flagship cannot answer', async () => {
		expect(await evaluateFlags(binding(() => new Error('down')))).toEqual(flagDefaults)
	})

	it('falls back to the default when the binding throws before it answers', async () => {
		const broken: BooleanFlags = {
			getBooleanValue() {
				throw new Error('not bound')
			},
		}
		expect(await evaluateFlags(broken)).toEqual(flagDefaults)
	})
})
