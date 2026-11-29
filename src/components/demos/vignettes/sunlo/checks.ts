// Upstream: mhsnook/sunlo src/features/deck/collections.ts @ 7090fcbc0e32fbe0dc8cff922132cbce63059874
// Upstream: mhsnook/sunlo src/features/review/collections.ts @ 7090fcbc0e32fbe0dc8cff922132cbce63059874

/** Checks Sunlo declares with Scenetest's `should()`, beside the code that writes cards and reviews. */
export type Check = { name: string; file: string }

export const checks = {
	cardInsert: {
		name: 'user_card insert returned rows matching the optimistic cards',
		file: 'src/features/deck/collections.ts',
	},
	reviewInsert: {
		name: 'user_card_review insert returned one row per review submitted',
		file: 'src/features/review/collections.ts',
	},
} satisfies Record<string, Check>
