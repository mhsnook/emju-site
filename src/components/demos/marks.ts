const marks = ['--color-mark-violet', '--color-mark-teal', '--color-mark-amber']

/** The highlighter colour for the `i`th item, at `strength` percent. */
export const markColour = (i: number, strength: number) =>
	`color-mix(in oklch, var(${marks[i % marks.length]}) ${strength}%, transparent)`
