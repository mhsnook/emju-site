/**
 * Copy for the /demos page. Plain data, like `site.ts`. Which apps run live, and at what size,
 * is decided by the demo folders under `demos/`; this file only says what to call them.
 */

export type DemoView = {
	label: string
	caption: string
	/** For a live demo, where the app opens for this view. */
	path?: string
}

export type DemoCopy = {
	id: 'sporelight' | 'harness' | 'scenetest' | 'sunlo' | 'rsvp-reader' | 'pomoduo'
	name: string
	/** How the app is named in the sentence, and what follows it there. */
	word: string
	after: string
	status: string
	/** Shown before the path in the window's address bar. */
	host: string
	line: string
	about: string
	shows: string[]
	views: DemoView[]
	/** The view shown first, counting from 1. */
	start?: number
	/** What each screen is called, for an app shown as several members' screens. */
	screens?: string[]
	/** A version of the app a visitor turns on by clicking, e.g. one that loads a video host. */
	variant?: { name: string; label: string; on: string }
	ways: { label: string; text: string }[]
	links: { label: string; href: string }[]
}

export const demosPage = {
	title: 'Demos',
	description: 'EMJU’s own apps, running in the page: pick one, then pick a view of it.',
	eyebrow: 'Demos',
	sentenceStart: 'Lately we’ve been making ',
	prompt: 'Pick one to open its demo.',
	illustration: 'An illustration',
	vignette: 'A scripted replay',
	narrow: 'The live demo needs a wider screen. This is an illustration of it.',
	loading: 'Starting',
	needsRealApp: 'That part needs the real app.',
	shows: 'What it shows',
	about: 'About',
	talk: 'Talk to us about',
	openFrame: 'Open the demo in its own tab',
} as const

export const demoCopy: DemoCopy[] = [
	{
		id: 'sporelight',
		name: 'Sporelight',
		word: 'Sporelight',
		after: ', ',
		status: 'Live, growing',
		host: 'sporelight.emju.in',
		line: 'A tracker for where decision-makers stand on open questions. Models read the news; people decide what it means.',
		about: 'Every claim on the record shows who made it: an agent, a reader or an editor. Sporelight is built so anyone can run their own instance, with their own rules for what to trust, and draw on what partners’ instances have already established.',
		shows: ['human-in-the-loop AI', 'federated trust', 'research tooling', 'MCP'],
		views: [
			{
				label: 'Review queue',
				caption:
					'An editor checks what the news reader found before anything goes on the record. Try publishing it.',
				path: '/news/review',
			},
			{
				label: 'A question',
				caption:
					'What a reader sees: where each person stands, and the source for each reading.',
				path: '/q/health-bill',
			},
		],
		ways: [
			{
				label: 'Have us run it for you',
				text: 'We can stand up and run an instance for your organisation, and shape it around the questions, sources and reviewers you care about.',
			},
			{
				label: 'Hire us for your own build',
				text: 'If you want AI-driven research with people firmly in the loop, or a shared record of truth across partner organisations, this is our working model for it.',
			},
		],
		links: [
			{ label: 'Open the app', href: 'https://sporelight.emju.in' },
			{ label: 'Source code', href: 'https://github.com/mhsnook/sporelight' },
		],
	},
	{
		id: 'harness',
		name: 'HTTP contract harness',
		word: 'a harness for moving websites',
		after: ', ',
		status: 'A recorded run, on simulated sites',
		host: 'localhost:4800',
		line: 'A record and a method for moving a website to a new framework or host, route by route.',
		about: 'It lists a site’s routes, weights them by real traffic, measures the old site and the new one the same way, and keeps the whole history of the move: what was measured, what was tried and what was decided.',
		shows: ['migrations', 'performance', 'Next.js → TanStack Start'],
		views: [
			{
				label: 'Profile',
				caption:
					'Measure what every route of the old site does today, and lock it in. The sites here are simulated.',
				path: 'profile',
			},
			{
				label: 'Dev parity',
				caption: 'A redirect that changed from 301 to 308, caught before anything deployed.',
				path: 'dev-failing',
			},
			{
				label: 'Production',
				caption:
					'Slower in production: both sites side by side, and a prompt to hand to an agent.',
				path: 'production-failing',
			},
			{
				label: 'Good enough',
				caption: 'A person decides what is good enough, and the reason stays on the record.',
				path: 'good-enough',
			},
		],
		start: 3,
		ways: [
			{
				label: 'Hire us for your move',
				text: 'Moving off Next.js, off Vercel, or both? We arrive with half the tooling already built, and keep building it through your project.',
			},
			{
				label: 'Use it yourself',
				text: 'It’s open source. If your team would rather run the port in-house, we’re happy to help you set it up.',
			},
		],
		links: [{ label: 'Source code', href: 'https://github.com/mhsnook/http-contract-harness' }],
	},
	{
		id: 'scenetest',
		name: 'Scenetest',
		word: 'Scenetest',
		after: ', ',
		status: 'Open source',
		host: 'scenetest',
		line: 'End-to-end tests written as scenes, with several people acting at once, run on every pull request.',
		about: 'A test is a scene plus checks. Scenes are written in Markdown, the checks live next to the app code, and a Durable Object watches each pull request, starts a fresh machine to run the scenes, and reports back.',
		shows: ['testing', 'multiplayer apps', 'Durable Objects', 'CI infrastructure'],
		views: [
			{
				label: 'A scene',
				caption:
					'A scene written in Markdown drives the app beside it, and the app’s own checks pass as it goes.',
			},
		],
		ways: [
			{
				label: 'Have us run it for you',
				text: 'We can set Scenetest up across your repositories and run the test machines, so every pull request gets the full scene suite.',
			},
			{
				label: 'Hire us for your own build',
				text: 'Testing a collaborative or realtime app, or carrying a lot of moving infrastructure? That’s the work this was built from.',
			},
		],
		links: [{ label: 'Source code', href: 'https://github.com/scenetest/scenetest-js' }],
	},
	{
		id: 'sunlo',
		name: 'Sunlo',
		word: 'Sunlo',
		after: ', ',
		status: 'In incubation',
		host: 'sunlo.app',
		line: 'A social language-learning app: learners ask for the phrases they need, native speakers answer, spaced repetition does the rest.',
		about: 'Sunlo is built around how people have always learned languages: from the people near them. It pairs community-curated phrases with a careful spaced-repetition engine, starting with a pilot group learning Kannada.',
		shows: ['pedagogy', 'spaced repetition', 'community content', 'realtime'],
		views: [
			{
				label: 'Library and review',
				caption: 'Pick phrases in the library, and they come up in your next review.',
			},
		],
		ways: [
			{
				label: 'Take it on',
				text: 'Sunlo is in incubation and open to a corporate partner, or a co-founder who wants to grow it into a business.',
			},
			{
				label: 'Hire us for your own build',
				text: 'Have software that could use a learning component, or an AI coach that helps people practise? We’ve built the hard parts once already.',
			},
		],
		links: [{ label: 'Open the app', href: 'https://sunlo.app' }],
	},
	{
		id: 'rsvp-reader',
		name: 'RSVP reader',
		word: 'a reader that studies its reader',
		after: ' and ',
		status: 'In progress',
		host: 'rsvp-reader',
		line: 'A speed reader that runs a small experiment on each reader, then tells them which settings help.',
		about: 'Over days or weeks it varies the font, the colours and how many words appear at once, watches how the reader responds, and reports which settings went with faster, more comfortable reading for them.',
		shows: ['accessibility', 'individual learners', 'n-of-1 trials'],
		views: [
			{
				label: 'Reading',
				caption: 'One word at a time, centred on the letter your eye lands on.',
			},
		],
		ways: [
			{
				label: 'Hire us for your own build',
				text: 'If accessibility matters to your organisation, work with developers who care about it as much as you do.',
			},
			{
				label: 'Have us build one for you',
				text: 'A reader, or a browser, fitted to your organisation or your team’s material, built from what we’ve learned here.',
			},
		],
		links: [{ label: 'Source code', href: 'https://github.com/mhsnook/rsvp-reader' }],
	},
	{
		id: 'pomoduo',
		name: 'Pomoduo',
		word: 'Pomoduo',
		after: '.',
		status: 'Live',
		host: 'pomoduo.emju.in',
		screens: ['Sam’s screen', 'Esha’s screen'],
		variant: {
			name: 'youtube',
			label: 'Play the music (loads YouTube)',
			on: 'Music from YouTube, on Sam’s screen',
		},
		line: 'A pomodoro timer for working alongside friends, with one shared clock and a dance break.',
		about: 'Anyone in the session can start, pause or skip the clock, and everyone’s timer and music move together. On break you vote for dance music or a quick call; when the break ends, the call cuts and the work track picks up again.',
		shows: ['delight', 'multiplayer', 'audio calls', 'realtime sync'],
		views: [
			{
				label: 'A session',
				caption: 'One shared clock for everyone in the room, and a vote at every break.',
			},
		],
		ways: [
			{
				label: 'Have us run it for you',
				text: 'We can deploy Pomoduo for your team, under your own name, and shape it around how you work.',
			},
			{
				label: 'Hire us for your own build',
				text: 'Want your organisation to have its own productivity and teamwork tools? This is the kind of small, live, pleasant software we make.',
			},
		],
		links: [
			{ label: 'Open the app', href: 'https://pomoduo.emju.in' },
			{ label: 'Source code', href: 'https://github.com/mhsnook/pomoduo' },
		],
	},
]
