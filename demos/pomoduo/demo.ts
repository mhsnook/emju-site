import type { DemoConfig } from '@emju/demo-kit/config'

export default {
	id: 'pomoduo',
	repo: 'https://github.com/mhsnook/pomoduo',
	pins: {
		published: '66eea34208098fa280e359cbd0727c3853d8bf04',
		proposed: '66eea34208098fa280e359cbd0727c3853d8bf04',
	},
	install: ['--ignore-scripts'],
	width: 800,
	build: {
		entry: 'src/entry.tsx',
		boot: 'src/boot.ts',
		files: { 'src/client/lib/youtube.ts': 'src/youtube.ts' },
		packages: { 'party-db/client': 'src/party-db-client.ts' },
		documents: { room: 'src/room.ts' },
		plugins: ['@vitejs/plugin-react', '@tailwindcss/vite'],
	},
	screens: [
		{ member: 'sam', name: 'Sam' },
		{ member: 'esha', name: 'Esha' },
	],
	room: 'room',
	frame: {
		title: 'Pomoduo',
		// It looks up each video's title on its own; without YouTube the playlist shows the ids.
		quiet: ['https://www.youtube.com/'],
	},
	variants: {
		youtube: {
			allow: {
				'script-src': ['https://www.youtube.com', 'https://s.ytimg.com'],
				'frame-src': ['https://www.youtube.com', 'https://www.youtube-nocookie.com'],
				'img-src': ['https://i.ytimg.com'],
			},
			pass: ['https://www.youtube.com/oembed'],
		},
	},
} satisfies DemoConfig
