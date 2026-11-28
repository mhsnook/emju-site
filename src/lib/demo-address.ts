export type DemoAddress<Id extends string> = { demo?: Id; view?: number }

/**
 * Reads an app and a view from the shapes people might share: `pomoduo/2` (a path under
 * /demos) or `#pomoduo-2` (a hash). View 1 is the default, so it comes back as undefined.
 */
export function demoAddress<Id extends string>(text: string, ids: readonly Id[]): DemoAddress<Id> {
	const match = /^#?\/?([a-z0-9-]+?)(?:[/-](\d+))?\/?$/.exec(text.trim().toLowerCase())
	const demo = ids.find((id) => id === match?.[1])
	if (!demo) return {}
	const view = Number(match?.[2])
	return { demo, view: view > 1 ? view : undefined }
}
