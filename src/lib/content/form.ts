import { z } from 'zod'

type Node = Record<string, unknown>
export type UiSchema = { [key: string]: unknown }

const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Move the `ui:` keys a schema's `.meta()` carries into the uiSchema react-jsonschema-form reads,
 * following the same properties and items, so a form hint is written once, in the schema.
 */
function liftUi(schema: Node): { schema: Node; ui: UiSchema } {
	const out: Node = {}
	const ui: UiSchema = {}
	for (const [key, value] of Object.entries(schema)) {
		if (key.startsWith('ui:')) ui[key] = value
		else out[key] = value
	}
	if (isNode(out.properties)) {
		const properties: Node = {}
		for (const [name, child] of Object.entries(out.properties)) {
			if (!isNode(child)) continue
			const lifted = liftUi(child)
			properties[name] = lifted.schema
			if (Object.keys(lifted.ui).length) ui[name] = lifted.ui
		}
		out.properties = properties
	}
	if (isNode(out.items)) {
		const lifted = liftUi(out.items)
		out.items = lifted.schema
		if (Object.keys(lifted.ui).length) ui.items = lifted.ui
	}
	return { schema: out, ui }
}

/** The JSON schema and uiSchema for editing documents of a zod schema in a form. */
export function formFor(schema: z.ZodType) {
	return liftUi(z.toJSONSchema(schema, { target: 'draft-07', io: 'input' }) as Node)
}
