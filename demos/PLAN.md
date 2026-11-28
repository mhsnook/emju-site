# Demos page: plan and handoff

This file carries the plan for `/demos` from the planning session to whoever builds it. It
records what was decided, what was tested, and what was not. Delete it once the page ships and
its content has moved into `CLAUDE.md` and the code.

## What we are building

A `/demos` page on emju.in that shows EMJU's own apps running inside a browser-window frame.
The visitor picks an app from a sentence ("Lately we've been making Sporelight, a harness for
moving websites, Scenetest, Sunlo, a reader that studies its reader and Pomoduo."), then picks
a view of it. The frame shows that screen, live where we can.

The design is option D, "Sentence index, browser window". Its source is in
[`design/Sentence.dc.html`](design/Sentence.dc.html), including the starting copy for all six
apps. Match how it looks using this codebase's own components and conventions (`CLAUDE.md`).
Optimise for desktop. On phones, cut hard: anything that is not broken and not lying is fine.

## Decisions already made

1. **emju-site owns the demos.** The app repositories are upstream source. We build their real
   code here, at a pinned commit, with content we supply.
2. **The frame is a same-origin iframe of our own build.** A shadow root was tried and rejected:
   breakpoints follow the page instead of the frame, and `@property` and `@font-face` rules
   inside a shadow root do not register.
3. **The frame has no network.** The browser refuses it, and a guard answers quietly.
4. **App skin means it is the real app. EMJU skin means it is our illustration.** We do not
   hand-build lookalikes in an app's skin.
5. **A demo only shows screens that exist upstream.**
6. **Pins live in config for now:** a `published` and a `proposed` commit per demo. A newer
   proposal replaces an unapproved one. A D1 and R2 admin comes later, only if we want it.
7. **A dev-only review page** lists each demo's published and proposed builds with gate results
   and screenshot diffs. It stands in for an admin.
8. **Screenshots from the gates** are also the loading state and the phone fallback.
9. **One workspace package** holds the builder, the gates and the frame runtime. Each demo is a
   plain folder, `demos/<app>/`. The frame component is ordinary site UI in `src/`.
10.   **Pomoduo shows two screens sharing one session.** YouTube loads only after a click.
11.   **The harness shows four recorded stages.** Sunlo's FSRS page is dropped.

## How a demo runs

All of this was tested in headless Chromium only. The spikes that first proved it were removed once
the kit replaced them; they are in commit `8ea990a` (`demos/spikes/`).

**The frame document is ours.** Before any app code loads, it installs:

- a content security policy: `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src
'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'`. The spikes
  set it with a `<meta>` tag. The Worker should send it as a header on the frame route.
- `localStorage` and `document.cookie` replaced by in-memory versions, so nothing a demo writes
  lands on emju.in.
- a `fetch` that answers 503 with `{ error }` and tells the host page by `postMessage`, so the
  window chrome can say that part needs the real app. Add `WebSocket` and `EventSource` stubs
  where an app uses them.
- `z.config({ jitless: true })` as the first import of the bundle. zod 4 otherwise probes for
  `eval` once with `new Function("")`, and the policy logs a violation.

**Content is handed in.** The frame cannot fetch, so content arrives by `postMessage` or is
embedded in the frame document.

**The app always lays out at a fixed width.** Each demo declares a logical width (1280 by
default, 1600 for the harness). The window scales the iframe to fit with a CSS transform, so a
narrow page never tips the app into its phone layout. Clicks land correctly through the scale.
The window may be wider than the text column: the spikes use `min(100vw - 40px, 1400px)`.
Below some scale, show the screenshot instead.

**The address bar is real.** Apps with a router run it on memory history, and the bar shows the
router's location after the app's real host name.

**The theme morph.** Register the app's colour tokens with `CSS.registerProperty` (syntax
`<color>`), set them to EMJU's values on the frame's root, then remove the overrides with
`transition: --token 1s` on the root. Everything below follows, including `color-mix()` values.
The host can do this from outside because the frame is same-origin. Font families cannot
interpolate. Tested on Sporelight's tokens.

## How a demo is built

- **The driver runs upstream's own toolchain.** `demos/kit/src/build.ts` loads
  Vite, the React plugin and Tailwind from the upstream checkout's `node_modules`, with the
  checkout as the Vite root. Each app keeps its own lockfile, and there is no React or router
  version coupling with this site. Run `pnpm install --frozen-lockfile` in the checkout first
  (`--ignore-scripts` for Pomoduo and Sunlo).
- **Stand-ins replace one module or one package.** The driver swaps a named upstream file or a
  package name for a file of ours. A stand-in's own imports resolve from upstream's
  `node_modules`. `@upstream/…` names a file in the checkout.
- **Still to build:** checkouts at pinned commits in a gitignored cache, hashed file names and a
  manifest, and a tsconfig per demo that extends upstream's (upstream code only typechecks
  under its own compiler options).

**Three gates run when a new upstream commit is pulled:**

1. Typecheck our stand-ins and entry against the new source.
2. Parse the published content with the new build's own zod schemas.
3. Screenshot each view on the old and new builds with the same content, and diff.

All clean: the proposed pin can advance. A visual change waits for approval. A parse failure
stays pinned and reports the zod issues.

## Content

- Marketing copy for the page (the sentence, captions, "about" text, links) is site content. It
  goes in `src/content/` as data, per `CLAUDE.md`.
- Each demo's content document (a dataset, a recording, a persona) lives with the demo and is
  stamped with the commit it was written against.
- zod is not a dependency of this site yet. The content model will need it.
- Every demo has links to the real thing, such as "Open the app", "Browse the library" or the
  source repository.

## The six apps

Commits are the ones the spikes ran against.

### Sporelight (`2517b42`): build now

- **Demo:** the whole route tree, with data in the tab. The review queue opens signed in as an
  editor. Publishing works and shows up on the public pages.
- **Stand-ins:** `src/lib/db.ts` becomes upstream's own file with one line changed, so that
  `createPartyDb` gets an in-memory transport (party-db documents `subscribe` and `send` as the
  seam). The package `better-auth/react` becomes a fixed session.
- **Content:** a dataset keyed by collection name, written with upstream's fixture builders and
  checked against upstream's collection schemas.
- **Not done:** switching between member and editor (upstream resyncs when the signed-in person
  changes, so a switchable session should flow through; unrun). Leaving screens out of the build
  and splitting by route (the router plugin has both; unrun). Modals. The bundle is the whole
  tree, 282 KB gzipped.
- **Checked:** Sporelight has no "Trust & partners" screen at `2517b42`, only a "sent in by a
  partner" label, so that view is dropped. The second view is a question page (`/q/health-bill`).
- **Found while building:** the spike's dataset never showed a published reading on the public
  pages. Its acts had no date, and Sporelight counts no act without one; its proposal was an
  unread `news_search` lead. The dataset now uses dated acts, a `model` proposal and passages.

### HTTP contract harness (`33edfb8`): build now

- **Demo:** the real dashboard (`src/server/dashboard.html`, one self-contained file) stepped
  through four recorded stages of a simulated port. Views, with draft captions:
   1. Profile: "Measure what every route does today, and lock it in."
   2. Dev parity, failing: "A redirect that changed from 301 to 308, caught before anything
      deployed."
   3. Production, failing, with the city route open (the default): "Slower in production: both
      sites side by side, and a prompt to hand to an agent."
   4. Good enough: "A person decides what is good enough, and the reason stays on the record."
- **How:** `runDemo` has a checkpoint callback. The recorder saves `GET /api/state` at each
  checkpoint (about five minutes for all seven). The frame answers that request from the
  recording. A new stage arrives through the dashboard's own stream, by firing a `change` event
  on a stand-in `EventSource`. Controls that post to the server get a 503, which the dashboard
  shows in its own error line.
- **Content is recorded, not written.** We choose the stages, captions and which route is open.
  A new dashboard is checked by rendering the old recording. Re-record only when it can no
  longer read it.
- **Not done:** the default filter hides passing routes; the dashboard keeps that preference in
  `localStorage`, so seed it (unrun). Recordings show a temp directory and loopback addresses
  until harness issue 1 lands. The caption must say the sites are simulated.

### Pomoduo (`66eea34`): build now

- **Demo:** two members' screens side by side in one session. A pause on one pauses the other.
- **Stand-ins:** the package `party-db/client` is re-exported with only `partyTransport`
  replaced. A small room in the tab answers the session's endpoints using upstream's own
  `apply` from `src/shared/clock.ts` and its zod request schemas. `SessionPage` mounts directly
  with a session id.
- **For two screens:** the room has to live in the host page, with each frame talking to it by
  message. Each frame already has its own in-memory cookie jar and storage, so two members
  should not collide. Two frames have not been run.
- **YouTube on a click:** a policy cannot change after load. The host has to reload the frame
  with a variant the Worker serves with YouTube allowed.
- **Not done:** the call (expect the app's own "not set up" message from a 503; unrun). The room
  in the spike leaves out presence timeouts, call closing, track lengths and ending an empty
  session, until pomoduo issue 12 lands.

### RSVP reader (`97f7695`): waits on upstream

Reading and library screens only. It builds and runs with storage seeded, but cannot open at a
screen, has no schemas, and loads its main font from Google at runtime. The design's "Today's
condition" and "Trial report" views do not exist upstream yet; leave them out.

### Sunlo (`7090fcb`): waits on upstream and on us

Three views are planned: a showcase (a review card and a friend chat at phone width, with
placeholder content), a request thread on the real route, and the coach replaying a scripted
conversation. The whole app builds with its one Supabase client module swapped for a stand-in.
The stand-in in `demos/spikes/later/` at `8ea990a` answers nothing and logs each call; the real one is not written.
A full review session is parked.

### Scenetest: waits on upstream

A watch view: the scene's script beside a stage that shows the app, replaying a recorded run.

### Until an app is ready

Show its EMJU-skin illustration from the design, with its links.

## Upstream issues filed

| Repository                    | Issue | What it unblocks                                |
| ----------------------------- | ----- | ----------------------------------------------- |
| mhsnook/rsvp-reader           | 26    | The reading and library demo                    |
| mhsnook/rsvp-reader           | 25    | The "today's condition" view, later             |
| mhsnook/http-contract-harness | 1     | Clean recordings, and a state schema for gate 2 |
| mhsnook/sunlo                 | 891   | The showcase view                               |
| scenetest/scenetest-js        | 263   | The watch view                                  |
| mhsnook/pomoduo               | 12    | One shared module for the session's rules       |

## Build order for this phase

1. The workspace package: the driver, pinned checkouts, and the frame runtime (policy, guards,
   scale-to-fit, messages).
2. The `/demos` page from the design, with the window frame, the sentence picker, the views bar
   and the phone fallback. Add the nav entry, test ids and a scene.
3. Sporelight end to end, including the theme morph.
4. The harness: recorder, four views.
5. Pomoduo: two screens, one room.
6. The gates and the dev-only review page.
7. Illustrations and links for the three apps that are waiting.

Settled with the owner: apps do not get pages of their own. `/demos?demo=<app>&view=<n>` is the
one address, and it opens the page scrolled to the window with that app and view picked. Hosts:
`sporelight.emju.in` and `pomoduo.emju.in`.

## Verified while building (headless Chromium only)

- `allow-popups` is needed: without it Chromium blocks a frame's link from opening a new tab.
  The frame has `allow-popups allow-popups-to-escape-sandbox`, and the runtime opens outside
  links in a new tab itself.
- Workers serve `public/_headers` on the frame route (checked under `vite preview`), once
  `assets.html_handling` is `none`.
- Split by route with upstream's own router plugin, Sporelight's review queue loads 24 chunks.

- The theme morph works on the harness dashboard's tokens (`--bg`, `--panel`, `--ink`, …).
- `pnpm demos record harness` records the four stages in about four minutes; set
  `DEMOS_CHROMIUM` when Playwright's own Chromium is not installed.
- The harness frame's "copy prompt" button writes to the clipboard from inside the frame.
- A live demo's window fills the screen below the sticky header. The app keeps its width and
  takes the height left, so there is no fixed logical height any more.
- Pomoduo: two members' screens share one session through a room in a hidden third frame, over
  a BroadcastChannel the page names for each visit. The plan put the room in the host page; a
  frame keeps upstream's code under the frame policy, and it outlives the screens the same way.
  A pause on one screen pauses the other, and the music click reloads only Sam's screen, as the
  same member, with the clock where it was.
- Pomoduo's YouTube variant loads the iframe API and both players. Only the first screen gets it,
  so the music does not play twice. In the base frames a stand-in for `lib/youtube.ts` holds the
  API load back, so nothing is refused and the console stays clean.
- Pomoduo uses EMJU's own theme, so it has no colour change.
- Sporelight's name change (`POST /api/me/name`) is answered in the tab with upstream's
  `displayNameSchema` and the same `people` update the server makes.

## Not verified

- Anything in Firefox or Safari.
- How large the demo bundles are once split by route.
