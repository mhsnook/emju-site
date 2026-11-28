import type { DemoConfig } from '@emju/demo-kit/config'

export default {
	id: 'harness',
	repo: 'https://github.com/mhsnook/http-contract-harness',
	pins: {
		published: '33edfb8c011d242a344040c04e39b5f0ebe46455',
		proposed: '33edfb8c011d242a344040c04e39b5f0ebe46455',
	},
	prepare: [['pnpm', 'build']],
	size: { width: 1600, height: 900 },
	page: { from: 'src/server/dashboard.html', boot: 'src/boot.ts' },
	record: 'record.ts',
	frame: {
		title: 'HTTP contract harness',
		path: 'production-failing',
		inlineScripts: true,
		// Its default, "needs attention", hides the passing routes that make the table worth reading.
		storage: { 'harness:state': 'all' },
		refusal:
			'This is a recording. Runs, locks and ratchets need the real harness: try `hch demo`.',
		morph: {
			'--bg': 'oklch(99% 0.004 95)',
			'--panel': 'oklch(96.5% 0.006 95)',
			'--ink': 'oklch(26% 0.02 310)',
			'--muted': 'oklch(50% 0.02 310)',
			'--line': 'oklch(92.5% 0.008 95)',
			'--accent': 'oklch(54% 0.07 310)',
		},
		morphDark: {
			'--bg': 'oklch(20% 0.02 310)',
			'--panel': 'oklch(17% 0.02 310)',
			'--ink': 'oklch(93% 0.01 95)',
			'--muted': 'oklch(70% 0.01 95)',
			'--line': 'oklch(28% 0.02 310)',
			'--accent': 'oklch(72% 0.11 310)',
		},
	},
} satisfies DemoConfig
