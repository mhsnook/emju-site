# CLAUDE.md

Guidance for working in this repo.

## What this is

Marketing site for EMJU (a consulting firm). Two marketing pages: front page (`/`) and
contact (`/contact`), plus standalone microprojects under `(projects)` — currently
`/pomodance`. No auth. TanStack Start (React 19) on Cloudflare Workers.

## Conventions

- **Content is data.** Marketing copy for the front page and contact page lives in
  `src/content/site.ts` — edit it there, not in JSX. Keep that file to site content only, so
  it stays easy to move to a CMS later; app UI strings (a microproject's buttons, dialogs
  and labels) belong inline in the components that render them. Shared facts about the
  company — its name, site and repo URLs — stay in `company` there, so a microproject
  crediting EMJU imports them rather than restating them.
- **Edited content.** The demos page's copy can be edited in the admin (`/admin`, see the
  README's "Content admin"). Its shapes are zod schemas in `src/lib/content/`; the page's types
  are inferred from them, and `src/content/demos.ts` is the default data. A page reads such
  content through `getContent` in its loader, never by importing the default directly. Raise a
  type's `version` in `src/lib/content/registry.ts` when a schema change means stored documents
  may no longer fit. Put form hints in the schema's `.meta()` as `ui:` keys (e.g.
  `'ui:widget': 'textarea'`); `formFor` moves them into the form's uiSchema.
- **Fonts:** use the `font-display` class (Instrument Serif) for headings, `font-ui`
  (Instrument Sans) for labels/nav/buttons. Body text defaults to Atkinson Hyperlegible.
- **Styling:** Tailwind v4 + daisyUI v5. The theme (`emju` / `emju-dark`) is defined in
  `src/styles.css`. Prefer daisyUI semantic colors (`primary`, `base-100`, `neutral`, …).
- **Feature flags** come from Cloudflare Flagship through `getFlags()` in
  `src/server/flags.ts`, loaded once by the root route; components read them with
  `useLoaderData({ from: '__root__' })`. Add a flag to `src/lib/flags.ts` with its default, which
  is what tests and local dev get. Never call the `FLAGS` binding from a component.
- **Server-only code** goes under `src/server/`. Read env via `getEnv()` (which wraps
  `cloudflare:workers`), never `process.env` at module scope. Keep DB / secrets inside
  server functions, never in loaders or components.
- **Validation** that must run on client + server lives in `src/lib` (pure, no imports of
  server modules) so it stays unit-testable. Code only one microproject uses stays in that
  project's folder instead.

## Microprojects

A microproject is a self-contained toy or tool that shares the deployment but not the
marketing chrome. Each one is a single folder under the `(projects)` route group:
`src/routes/(projects)/<name>/`. The parentheses make the group pathless, so the URL is
just `/<name>`.

- `index.tsx` is the route. Everything else in the folder is prefixed with `-`, which the
  route generator skips: `-lib.ts`, `-lib.test.ts`, `-styles.css`.
- The prefix is not optional on `.ts`/`.tsx`. The generator routes every `.ts`, `.tsx`,
  `.js` and `.jsx` file it walks into, so a bare `lib.ts` would publish a `/<name>/lib`
  route. It ignores `.css` either way, but prefix that too so the rule stays "the route is
  `index.tsx`, everything else starts with `-`".
- A microproject brings its own chrome. Set `staticData: { bareLayout: true }` on the route
  and `src/routes/__root.tsx` drops the site header and footer for it; the page is then
  responsible for its own full-height background and footer.

## Demos

`/demos` runs EMJU's own apps in a frame. The apps are built here from their public
repositories at a pinned commit. [`demos/README.md`](demos/README.md) explains how it fits
together and how to add a demo.

- The `demos-page` flag (Flagship, see the README's "Feature flags") shows or hides the Demos
  links in the header and footer; `/demos` itself is always served. It must default to on, or
  be removed, once the page has launched.

- `demos/kit/` is the `@emju/demo-kit` workspace package: the CLI (`pnpm demos build`), the
  runtime inside each frame (`/frame`), and the page's side of it (`/host`).
- Each app is a folder `demos/<app>/`. `demo.ts` holds its pins, width, stand-ins and frame
  settings. `src/` is compiled against the upstream checkout, so it is left out of this site's
  typecheck; its bare imports resolve from upstream's `node_modules`.
- `pnpm dev` and `pnpm build` run `pnpm demos build` first. The first run clones each pinned
  commit into `demos/.cache/` and installs its dependencies; after that a build is skipped
  unless the pin, the demo folder or the kit changed. Builds land in `public/demo/<app>/`
  (gitignored with the cache). Each frame's policy is written to a marked block in
  `public/_headers`; the rest of that file is the site's own.
- A demo is either a Vite build of the app (`build`, e.g. Sporelight) or one of upstream's own
  HTML documents with our boot script placed first (`page`, e.g. the harness dashboard).
  Recorded content is made by `pnpm demos record <app>` and committed in the demo folder.
- A demo can show several members' `screens` side by side, with a `room` document the page keeps
  open behind them (Pomoduo), and `variants` of its frame with a looser policy that the first
  screen opens with (Pomoduo's YouTube). `pass` lets named URL prefixes through to the network;
  `quiet` refuses requests without the "needs the real app" notice.
- The page's copy for each app is in `src/content/demos.ts`.
- `/demos?demo=<app>&view=<n>` is the page's only address; apps have no pages of their own.
  Landing on it scrolls to the window with that app and view picked.

## Testing

- Add `data-testid` (or `aria-label`) markers to new interactive elements so scenes can
  target them by intent.
- Unit tests: co-located `*.test.ts` in `src/lib`, `-*.test.ts` inside a microproject
  folder, or `*.test.ts` beside the code in `demos/kit/src`. E2E scenes: `scenetest/scenes/*.spec.md`.
- Scenetest's keyboard actor decides it has tabbed all the way round when two focusable
  elements share a tag and both lack an `id`. A scene that fails with "Tab focus cycled back"
  on a reachable element is hitting that: open the page by URL instead of clicking through, or
  give the first focusable element on the page an `id`.
- After a fresh `openTo`, allow for hydration before clicking handler-driven controls (the
  contact scene uses a short `wait`).

## Gate before committing

`pnpm format && pnpm lint && pnpm typecheck && pnpm test && pnpm build`
(and `pnpm scene` against a running `pnpm dev` when touching the UI/contact flow).

## Gotchas

- There is no `src/start.ts`, so TanStack Start puts its default CSRF middleware in front of
  every server function (it refuses cross-site calls with a 403). The admin's writes rely on it.
  Adding a `src/start.ts` replaces that default: its `requestMiddleware` must include
  `createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })`.
- `worker-configuration.d.ts` is generated by `wrangler types` (runs on `postinstall`); it's
  gitignored. Run `pnpm cf-types` after changing `wrangler.jsonc`.
- A demo frame's guards must run before any app code. The driver builds them as entries of
  their own, loaded by earlier `<script type="module">` tags; an import at the top of the
  app's entry is not enough, because the chunks the entry imports run before its body.
- `wrangler.jsonc` sets `assets.html_handling` to `none` so `/demo/<app>/frame.html` is served
  at that name. The default redirects it to `/demo/<app>/frame`.
- `src/routeTree.gen.ts` is generated. `pnpm dev` rewrites it on the fly; after moving or
  renaming route files outside a dev server, run `pnpm generate-routes` and commit the
  result. It also rewrites the `createFileRoute('…')` id in the moved file.
- `pnpm demos` runs `demos/kit/src/cli.ts` with plain `node`, which needs Node 22.18 or later
  to strip the types. `.node-version` pins Workers Builds to 24.
