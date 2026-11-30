/**
 * The site's feature flags, as the pages read them. Each flag's value comes from Cloudflare
 * Flagship (app `emju-site`) and falls back to its default here when the binding is absent, the
 * flag is not set, or Flagship cannot answer.
 */
export type Flags = {
	/** Show the /demos links in the header and footer. The page itself is served either way. */
	demosPage: boolean
}

export const flagKeys = { demosPage: 'demos-page' } as const satisfies Record<keyof Flags, string>

export const flagDefaults: Flags = { demosPage: false }

/** The cookie whose value is handed to Flagship as `preview`, for rules that show unreleased work. */
export const PREVIEW_COOKIE = 'emju_preview'

/** The part of the Flagship binding this site uses, so it can be stood in for in tests. */
export type BooleanFlags = {
	getBooleanValue(
		key: string,
		fallback: boolean,
		context?: Record<string, string>
	): Promise<boolean>
}

export async function evaluateFlags(
	flags: BooleanFlags | undefined,
	context: { preview?: string } = {}
): Promise<Flags> {
	const known = Object.fromEntries(
		Object.entries(context).filter((e): e is [string, string] => typeof e[1] === 'string')
	)
	const entries = await Promise.all(
		(Object.keys(flagKeys) as (keyof Flags)[]).map(async (name) => {
			const fallback = flagDefaults[name]
			if (!flags) return [name, fallback] as const
			try {
				return [name, await flags.getBooleanValue(flagKeys[name], fallback, known)] as const
			} catch {
				return [name, fallback] as const
			}
		})
	)
	return Object.fromEntries(entries) as Flags
}
