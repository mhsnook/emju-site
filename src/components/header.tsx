import { Link, useLoaderData } from '@tanstack/react-router'

import { company } from '../content/site'

export function Header() {
	const demosPage = useLoaderData({
		from: '__root__',
		// Undefined when the root loader failed; the shell still renders around the error page.
		select: (flags) => flags?.demosPage ?? false,
	})
	return (
		<header
			data-testid="site-header"
			className="border-base-300 bg-base-100/85 sticky top-0 z-30 border-b backdrop-blur"
		>
			<div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
				<Link
					to="/"
					aria-label="EMJU home"
					className="font-display text-base-content text-2xl tracking-tight whitespace-nowrap"
				>
					{company.name}
					<span className="text-primary">.</span>
				</Link>

				<nav aria-label="Primary" className="font-ui flex items-center gap-1">
					<ul className="hidden items-center gap-1 sm:flex">
						{/*nav.slice(0, -1).map((item) => (
							<li key={item.href}>
								<a
									href={item.href}
									className="rounded-field text-base-content/70 hover:bg-base-200 hover:text-base-content px-3 py-2 text-sm transition-colors"
								>
									{item.label}
								</a>
							</li>
						))*/}
					</ul>
					{demosPage && (
						<Link
							to="/demos"
							data-testid="header-demos-link"
							className="rounded-field text-base-content/70 hover:bg-base-200 hover:text-base-content [&.active]:text-base-content [&.active]:decoration-primary px-2 py-2 text-sm transition-colors max-[379px]:hidden sm:px-3 [&.active]:underline [&.active]:decoration-2 [&.active]:underline-offset-6"
						>
							Demos
						</Link>
					)}
					<Link to="/contact" data-testid="header-contact-link" className="btn btn-primary">
						Get in touch
					</Link>
				</nav>
			</div>
		</header>
	)
}
