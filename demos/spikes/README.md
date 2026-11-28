# Spikes

Working proofs from the planning session. They show that each approach in
[`../PLAN.md`](../PLAN.md) runs. They are reference code, not the product: replace them with the
real package and delete this folder.

## Run them

Each spike builds from a checkout of the app's repository, with that checkout's own
dependencies installed.

```sh
git clone --depth 1 https://github.com/mhsnook/sporelight ../../../upstream/sporelight
git clone --depth 1 https://github.com/mhsnook/pomoduo ../../../upstream/pomoduo
git clone --depth 1 https://github.com/mhsnook/http-contract-harness ../../../upstream/http-contract-harness
(cd ../../../upstream/sporelight && pnpm install --frozen-lockfile)
(cd ../../../upstream/pomoduo && pnpm install --frozen-lockfile --ignore-scripts)
(cd ../../../upstream/http-contract-harness && pnpm install --frozen-lockfile && pnpm build)
```

Then, from this folder:

```sh
U=../../../upstream
node build.mjs $U/sporelight sporelight/entry.tsx sporelight/dist /sporelight/dist/ \
  '{"src/lib/db.ts":"shims/db.ts"}' '{"better-auth/react":"shims/better-auth-react.ts"}'
node build.mjs $U/pomoduo pomoduo/entry.tsx pomoduo/dist /pomoduo/dist/ \
  '{}' '{"party-db/client":"party-db-client.ts"}'
node harness/build-frame.mjs $U/http-contract-harness
node harness/record.mjs $(realpath $U/http-contract-harness)   # about five minutes
node serve.cjs &                                                # http://localhost:4599
node check.cjs
```

Open `http://localhost:4599/sporelight/host.html`, `/harness/host.html` or `/pomoduo/host.html`
to look at one.

`harness/record.mjs` expects a Chromium at `/opt/pw-browsers/chromium`. `check.cjs` needs
`playwright` to be resolvable.

## What is here

| File | What it is |
| --- | --- |
| `build.mjs` | The build driver. Runs upstream's own Vite, with stand-ins for named files and packages |
| `serve.cjs` | A static server for this folder |
| `check.cjs` | A smoke check across the three spikes |
| `sporelight/memory-transport.ts` | A party-db transport whose room is a dataset in the tab |
| `sporelight/shims/db.ts` | Upstream's `src/lib/db.ts` with the transport line changed |
| `sporelight/shims/better-auth-react.ts` | Stands in for the `better-auth/react` package: one signed-in editor |
| `sporelight/dataset.ts` | A small dataset built with upstream's fixture builders, and the schema check |
| `harness/record.mjs` | Runs the harness's staged demo and saves the dashboard's state at each checkpoint |
| `harness/build-frame.mjs` | Puts the policy and the guard ahead of the dashboard's own script |
| `pomoduo/room.ts` | The session's room in the tab, built on upstream's `apply` and request schemas |
| `pomoduo/party-db-client.ts` | Stands in for `party-db/client`, replacing only the transport |
| `*/frame.html` | The frame document: policy, in-memory storage and cookies, the `fetch` guard |
| `*/host.html` | A stand-in for the window: scale-to-fit, and the messages a frame sends |
| `later/` | A logging Supabase stand-in for Sunlo, a seeded-storage example for RSVP reader, and the import tracer |

`harness/frame.html` and `harness/recording/` are generated and not committed.
