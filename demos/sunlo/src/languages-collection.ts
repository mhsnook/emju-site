export const languagesCollection = {
	toArray: [] as { lang: string; learners: number }[],
	isReady: () => true,
	onFirstReady: (_: () => void) => {},
}
