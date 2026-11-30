import type { ReactNode } from 'react'

/** A phone-sized screen in Sunlo's page colours, for a panel laid out at phone width. */
export function Phone({ children }: { children: ReactNode }) {
	return (
		<div className="border-base-content/20 bg-sl-background text-sl-foreground h-[34rem] w-full max-w-[22rem] overflow-hidden rounded-[2rem] border-[6px] p-4 shadow-lg">
			{children}
		</div>
	)
}
