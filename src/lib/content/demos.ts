import { z } from 'zod'

export const demoIds = [
	'sporelight',
	'harness',
	'scenetest',
	'sunlo',
	'rsvp-reader',
	'pomoduo',
] as const
export type DemoId = (typeof demoIds)[number]

const text = (title: string, description?: string) => z.string().min(1).meta({ title, description })
const long = (title: string, description?: string) =>
	z.string().min(1).meta({ title, description, 'ui:widget': 'textarea' })

export const demoViewSchema = z.object({
	label: text('Label', 'The view’s button under the window.'),
	caption: long('Caption'),
	path: z
		.string()
		.optional()
		.meta({ title: 'Path', description: 'For a live demo, where the app opens for this view.' }),
})

export const demoCopySchema = z.object({
	name: text('Name', 'Used on the tab, the address bar and the “About” heading.'),
	word: text('Word', 'How the app is named in the sentence at the top of the page.'),
	after: z
		.string()
		.meta({ title: 'After', description: 'What follows the word in the sentence, e.g. “, ”.' }),
	status: text('Status', 'Shown beside the address bar while the app runs.'),
	host: text('Host', 'Shown before the path in the window’s address bar.'),
	line: long('One line'),
	about: long('About'),
	shows: z.array(z.string().min(1)).meta({ title: 'What it shows' }),
	views: z.array(demoViewSchema).min(1).meta({ title: 'Views' }),
	start: z.int().min(1).optional().meta({
		title: 'First view',
		description: 'The view shown first, counting from 1.',
	}),
	screens: z.array(z.string().min(1)).optional().meta({
		title: 'Screens',
		description: 'What each screen is called, for an app shown as several members’ screens.',
	}),
	variant: z
		.object({
			name: text('Frame', 'The name of the frame variant in the demo folder.'),
			on: text('Status', 'Shown beside the address bar while the variant runs.'),
		})
		.optional()
		.meta({
			title: 'Variant',
			description: 'The frame the first screen opens instead of the default.',
		}),
	ways: z
		.array(z.object({ label: text('Label'), text: long('Text') }))
		.meta({ title: 'Ways to work with us' }),
	links: z
		.array(
			z.object({
				label: text('Label'),
				href: z.url({ protocol: /^https?$/ }).meta({ title: 'Address', pattern: '^https?://' }),
			})
		)
		.meta({ title: 'Links' }),
})

export const demosPageSchema = z.object({
	title: text('Title', 'The browser tab’s title.'),
	description: long('Description', 'For search results and link previews.'),
	eyebrow: text('Eyebrow'),
	sentenceStart: text('Sentence start', 'The words before the first app in the sentence.'),
	prompt: text('Prompt'),
	illustration: text('Illustration label'),
	narrow: long('Narrow-screen notice'),
	loading: text('Loading', 'Followed by the app’s name.'),
	needsRealApp: text('Blocked notice'),
	shows: text('“What it shows” heading'),
	about: text('“About” heading', 'Followed by the app’s name.'),
	talk: text('Contact button', 'Followed by the app’s name.'),
})

export type DemoView = z.infer<typeof demoViewSchema>
export type DemoCopy = z.infer<typeof demoCopySchema> & { id: DemoId }
export type DemosPage = z.infer<typeof demosPageSchema>
