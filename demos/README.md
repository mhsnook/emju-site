# Demos

`/demos` shows EMJU's own apps running inside a browser-window frame on the page. Each app is
built here from its public repository at a pinned commit, with its real code, and runs in a
same-origin iframe that has no network. Content the app would normally fetch is handed in or
answered inside the tab.

This folder holds the build and runtime (`kit/`) and one folder per app. The page that shows
them is ordinary site code in `src/`.

## How the pieces fit

| Where                             | What                                                                       |
| --------------------------------- | -------------------------------------------------------------------------- |
| `kit/src/config.ts`               | `DemoConfig` and `FrameConfig`: everything a demo can declare              |
| `kit/src/cli.ts`                  | `pnpm demos build`, `pnpm demos record <app>`, `pnpm demos checkout <app>` |
| `kit/src/build.ts`, `checkout.ts` | Pinned checkouts in `demos/.cache/`, and builds with upstream's own Vite   |
| `kit/src/frame/`                  | The runtime inside every frame: guards, storage, messages (`frame`)        |
| `kit/src/host/`                   | The page's side: `fit`, `listen`, `send`, `frameUrl`                       |
| `kit/src/messages.ts`             | `FrameMessage` and `HostMessage`, the only things page and frame say       |
| `kit/src/policy.ts`, `headers.ts` | Each frame document's content security policy, as `<meta>` and header      |
| `<app>/demo.ts`                   | The app's `DemoConfig`                                                     |
| `<app>/src/`                      | Our code compiled against the checkout: entry, boot, stand-ins, content    |
| `index.ts`                        | The registry the CLI and the page read                                     |
| `src/content/demos.ts`            | The page's copy for each app: sentence, views, captions, links             |
| `src/components/demos/`           | The window, the live frames, the illustrations                             |
| `src/components/demos/vignettes/` | Scripted panels copied from an app, for the apps that are hard to run live |

The doc comments on `DemoConfig`, `FrameConfig` and the `frame` object are the reference. This
file explains the shape and the steps.

## What happens when a demo runs

1. `pnpm demos build` (also run by `pnpm dev`, `pnpm start` and `pnpm build`) checks out each
   demo's `pins.published` commit, installs it with its own lockfile and package manager, and
   builds it into `public/demo/<app>/` with hashed file names. A build is skipped unless the
   pin, the demo folder or the kit changed.
2. The build writes a frame document, `frame.html`, that loads three things in order: the
   kit's runtime, the demo's `boot` module if it has one, then the app's entry.
3. The runtime installs the guards before any app code runs: in-memory `localStorage`,
   `sessionStorage` and cookies, no IndexedDB or service worker, a `fetch` that answers what the
   demo registered and refuses the rest with a 503, sockets and event streams that refuse, and
   outside links opened in a new tab. The policy (`connect-src 'none'`) is what stops the
   frame's own requests; the guards make the refusals quiet. Neither stops code that sets out to
   reach the network: the frame is same-origin with the page and its sandbox allows scripts, so
   it can call `parent.fetch`, read the page's cookies and touch its DOM. That is acceptable
   because a frame only runs code we build from a pinned commit, plus the hosts a variant
   allows (YouTube's player script, for Pomoduo). Moving the frames to their own origin would
   close it, but Pomoduo's screens and room need to share a `BroadcastChannel`.
4. On the page, `LiveDemo` lays each frame out at the app's `width`, scales it to the window,
   and gives it the height that is left. It tells the frame which view to show, and the frame
   reports its location (for the address bar), anything refused, and when it is ready.

## Adding a demo

1. Make `demos/<app>/demo.ts` exporting a `DemoConfig`: the repository, both pins (full commit
   hashes), the `width` the app lays out at, and its `frame` settings. Add it to `index.ts`.
2. Write `src/entry.tsx`. Import `frame` from `@emju/demo-kit/frame`, mount the app, and call
   `frame.location(...)` when its router moves and `frame.ready()` once it has drawn.
   `frame.path` is where the page asked it to open; `frame.on('navigate', ...)` moves it later.
3. Replace what reaches a server:
   - a named upstream file, with `build.files` (Sporelight's `src/lib/db.ts`);
   - a whole package, with `build.packages` (Sporelight's `better-auth/react`). A stand-in's own
     import of that package still reaches the real one, so it can re-export most of it;
   - an endpoint, with `frame.answer(...)` in the entry (Sporelight's `/api/me/name`).

   Validate with upstream's own schemas and write the way upstream's server does, so the demo
   cannot accept what the real app would refuse.

4. Put the content in the demo folder, built with upstream's own fixtures or recorded from
   upstream's own tools, and stamp it with the commit it was written against.
5. Add the app's copy and views to `src/content/demos.ts`. A view's `path` is passed to the
   frame; for an app without a router, the entry decides what a path means.
6. Run `pnpm demos build <app>` and open `/demos?demo=<app>`. In the frame's console,
   `window.__emjuDemo` lists policy violations and refused requests; both should be empty.

Bare imports in `src/` resolve from the checkout's `node_modules`, and `@upstream/<path>` names a
file in the checkout. That code only typechecks against upstream's compiler options, so it is
left out of this site's typecheck.

## The kinds of demo

- **A Vite build of the app** (`build`). Most demos. Sporelight builds its whole route tree with
  its own router plugin; Pomoduo mounts one component directly.
- **One of upstream's own HTML documents** (`page`). The harness dashboard is a single file with
  an inline script that runs while the page is parsed, so a module script would run too late.
  The kit bundles our `boot` as a classic script and puts it first in `<head>`.
- **Recorded content** (`record`). `pnpm demos record <app>` runs the module's default export
  against the checkout; the harness's recorder runs upstream's staged demo and saves the
  dashboard's state at four checkpoints. Recordings are committed.
- **Several screens and a room** (`screens`, `room`, `build.documents`). Pomoduo shows two
  members' screens side by side. The session lives in a hidden third frame the page keeps open,
  and they talk over a `BroadcastChannel` named for each visit, so a screen can reload without
  losing the session.
- **Variants** (`variants`). A second frame document with a looser policy, such as Pomoduo's
  `frame-youtube.html`. The page's copy names the one the first screen opens (`variant` in
  `src/content/demos.ts`); Pomoduo opens Sam's screen with YouTube from the start. Each frame
  document gets its own header rule in `public/_headers`.

`pass` lets named URL prefixes through to the network (and opens `connect-src` to their origins
only). `quiet` refuses requests without raising the window's "needs the real app" notice, for
requests the app makes on its own.

A new kind of demo usually means a new field on `DemoConfig`, handled in `build.ts` and, if the
page needs to know, in `LiveDemo`.

## Vignettes

Some apps are hard to run live: standing in for their whole data layer to show two screens costs
more than it shows. For those, the window shows a vignette instead: a few of the app's own
components, copied into `src/components/demos/vignettes/<app>/` and cut down, playing a script.
They are ordinary site code, built with the site, so they work at phone width too. The window
labels them "A scripted replay".

- **Copies say where they came from.** Each copied file starts with lines like
  `// Upstream: mhsnook/sunlo src/lib/review-sounds.ts @ <commit>`. `pnpm vignettes:upstream`
  lists the sources that have changed on the app's default branch since. Re-syncing a copy is
  done by hand.
- **An app's colour names are prefixed.** Sunlo's tokens live in `sunlo/skin.css` as `sl-…`, so a
  copied `bg-primary-700` becomes `bg-sl-primary-700` and never meets daisyUI's `primary`.
- **A script is data** (`src/lib/vignette-script.ts`), in Scenetest's verbs and selector grammar: `click`, `see`,
  `seeText`, `typeInto`, `wait`, with targets like `library-result sonja-rila library-bookmark`.
  `VignetteStage` plays it on a loop, waits while it is off screen, and stops for good at the
  visitor's first touch or focus. Scripted clicks are not trusted events, so a copy can tell them
  apart from the visitor's (Sunlo's review sounds play only for the visitor).
- A panel with a clock of its own (RSVP reader's playback) reads `useOnScreen()` from the stage and
  pauses while it is off screen. `onStep`, `onRun` and `onHandOver` let something beside the panel
  follow the script: Scenetest's runner shows the same script as a Markdown scene, highlighting
  the line playing on the Sunlo panel beside it, and lists the checks Sunlo's code declares as
  they pass.
- A copied stylesheet keeps its own scoping where it has one (Scenetest's sits under
  `.scenetest-dashboard`). Class names that daisyUI also uses are renamed: Scenetest's `.timeline`
  is `.st-timeline` here.
- A view gets a vignette by being listed in `vignettes/index.tsx`; any other view of an app that
  is not live shows its illustration.

## Things that look wrong but are not

- The runtime and the `boot` module are entries of their own, loaded by earlier
  `<script type="module">` tags. An import at the top of the app's entry would not be enough:
  the chunks the entry imports run before its body.
- Frame documents are served at `/demo/<app>/<name>.html` with `assets.html_handling` set to
  `none` in `wrangler.jsonc`; the default would redirect them.
- The iframe sandbox includes `allow-popups`: without it the browser blocks a frame's links from
  opening a new tab.
- `pins.proposed` is not read by anything yet. Checks that compare a proposed pin's build with
  the published one are planned.

## Testing

- Unit tests for the kit sit beside its code (`*.test.ts`).
- `scenetest/scenes/demos.spec.md` covers the page, and `vignettes.spec.md` the vignettes. It cannot see inside the frames, so check
  what happens there in a browser.
- Everything so far has been checked in headless Chromium only.
