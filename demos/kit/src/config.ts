/**
 * What a demo folder declares in its `demo.ts`. The site reads the parts it needs to draw the
 * window (`id`, `size`); the CLI reads the rest to check out, build and gate it.
 */
export type DemoConfig = {
	id: string
	/** The public repository the demo is built from. */
	repo: string
	pins: {
		/** The commit the site serves. */
		published: string
		/** A newer commit waiting on the gates and on approval. Same as `published` when none is. */
		proposed: string
	}
	/** Extra flags for `pnpm install --frozen-lockfile` in the checkout. */
	install?: string[]
	/** Commands to run in the checkout after installing, e.g. `["pnpm", "build"]`. */
	prepare?: string[][]
	/** The width the app lays out at. The window scales it to fit, and the app takes the height left. */
	width: number
	/** Paths are relative to the demo folder unless noted. Absent for a demo whose frame is not a Vite build. */
	build?: {
		entry: string
		/** A module to run after the frame's guards and before any app code, e.g. to configure zod. */
		boot?: string
		/** Upstream file (relative to the checkout) → our file. */
		files?: Record<string, string>
		/** Package name → our file. The file's own imports of that name still reach the real package. */
		packages?: Record<string, string>
		/** Vite plugins, loaded from the checkout's own `node_modules`. */
		plugins: PluginSpec[]
		/** More frame documents, by name → entry, each written to `<name>.html` with the same guards and boot. */
		documents?: Record<string, string>
	}
	/**
	 * For a demo whose frame is one of upstream's own HTML documents rather than a Vite build: the
	 * document (relative to the checkout), and our boot module, bundled as a classic script and
	 * placed ahead of the document's own scripts.
	 */
	page?: { from: string; boot: string }
	/** A module whose default export records this demo's content from the checkout. */
	record?: string
	/**
	 * Several screens of the app side by side, each a frame with these extra URL parameters.
	 * One screen when absent.
	 */
	screens?: Record<string, string>[]
	/** A frame document the page keeps open, out of sight, for as long as the demo is shown. */
	room?: string
	frame: FrameConfig
	/** How `pnpm demos gate` checks a proposed pin. */
	gate?: {
		/**
		 * Upstream's tsconfig for the app's code, relative to the checkout. Gate a extends it and
		 * adds our files to its program. Default `tsconfig.json`.
		 */
		tsconfig?: string
	}
	/**
	 * Other versions of the frame document, by name, written to `frame-<name>.html`. Each is the
	 * frame with these settings laid over it, e.g. a policy that allows a video host.
	 */
	variants?: Record<string, Partial<FrameConfig>>
}

/** A package name, called with no options, or the module, its export and the options to call it with. */
export type PluginSpec = string | { from: string; export?: string; options?: unknown }

/** Handed to the frame runtime inside the frame document. Must stay JSON. */
export type FrameConfig = {
	title: string
	/** The path the app opens at when the host asks for none. */
	path?: string
	/** Seed values for the in-memory `localStorage`. */
	storage?: Record<string, string>
	/** The app's colour tokens and EMJU's value for each. The frame opens in these and moves to the app's own. */
	morph?: Record<string, string>
	/** EMJU's values for the same tokens when the visitor's system is in dark mode. */
	morphDark?: Record<string, string>
	/** What a refused request tells the app, in the `error` of its 503. */
	refusal?: string
	/** Extra sources the policy allows, by directive. */
	allow?: Partial<
		Record<'script-src' | 'style-src' | 'img-src' | 'font-src' | 'frame-src', string[]>
	>
	/**
	 * URL prefixes the frame lets through to the network, e.g. a video host's title lookup. Their
	 * origins are added to the policy's connect-src; everything else is still refused.
	 */
	pass?: string[]
	/** URL prefixes refused without telling the page, for requests the app makes on its own. */
	quiet?: string[]
	/** The frame document carries an inline script of upstream's (a single-file dashboard). */
	inlineScripts?: boolean
}
