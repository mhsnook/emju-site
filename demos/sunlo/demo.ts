import type { DemoConfig } from '@emju/demo-kit/config'

export default {
	id: 'sunlo',
	repo: 'https://github.com/mhsnook/sunlo',
	pins: {
		published: '7090fcbc0e32fbe0dc8cff922132cbce63059874',
		proposed: '7090fcbc0e32fbe0dc8cff922132cbce63059874',
	},
	install: ['--ignore-scripts'],
	width: 420,
	build: {
		entry: 'src/review-card.tsx',
		files: { 'src/features/languages/collections.ts': 'src/languages-collection.ts' },
		plugins: ['@vitejs/plugin-react', '@tailwindcss/vite'],
	},
	frame: { title: 'Sunlo' },
} satisfies DemoConfig
