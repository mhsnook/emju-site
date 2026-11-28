import type { DemoConfig } from '@emju/demo-kit/config'

export default {
	id: 'sporelight',
	repo: 'https://github.com/mhsnook/sporelight',
	pins: {
		published: '2517b4216ec47feb1f40527e37f65820a9cacc73',
		proposed: '2517b4216ec47feb1f40527e37f65820a9cacc73',
	},
	width: 1280,
	build: {
		entry: 'src/entry.tsx',
		boot: 'src/jitless.ts',
		files: { 'src/lib/db.ts': 'src/db.ts' },
		packages: { 'better-auth/react': 'src/better-auth-react.ts' },
		plugins: [
			{
				from: '@tanstack/router-plugin/vite',
				export: 'tanstackRouter',
				options: { target: 'react', autoCodeSplitting: true },
			},
			'@vitejs/plugin-react',
			'@tailwindcss/vite',
		],
	},
	// Its tsconfig.json is a solution file; the app's code is in this project.
	gate: { tsconfig: 'tsconfig.app.json' },
	frame: {
		title: 'Sporelight',
		path: '/news/review',
		morph: {
			'--color-paper': 'oklch(96.5% 0.006 95)',
			'--color-surface': 'oklch(99% 0.004 95)',
			'--color-ink': 'oklch(26% 0.02 310)',
			'--color-muted': 'oklch(40% 0.02 310)',
			'--color-faint': 'oklch(54% 0.02 310)',
			'--color-line': 'oklch(85% 0.01 310)',
			'--color-accent': 'oklch(54% 0.07 310)',
			'--color-mint': 'oklch(94% 0.04 310)',
			'--color-terminal': 'oklch(26% 0.02 310)',
			'--color-editor': 'oklch(94% 0.03 205)',
			'--color-editor-deep': 'oklch(84% 0.06 205)',
		},
	},
} satisfies DemoConfig
