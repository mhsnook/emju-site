# EMJU site

Marketing "business card" site for **EMJU Education & Technology Services, Pvt Ltd** — a
front page and a contact page. No auth.

## Stack

TanStack Start (React 19) + TanStack Router · Tailwind v4 + daisyUI v5 · self-hosted
Atkinson Hyperlegible / Instrument Serif / Instrument Sans · Vitest + scenetest · oxlint +
oxfmt. Deployed to **Cloudflare Workers**, leaning on Cloudflare primitives throughout:

- **D1** (`DB` binding) for contact submissions, via Drizzle ORM
- **Email Routing** (`SEND_EMAIL` binding) for the contact notification
- **Turnstile** for spam protection

The only thing crossing the network at runtime is the Turnstile widget script; everything
else is a Worker binding.

## Getting started

```bash
pnpm install        # also runs `wrangler types`
pnpm db:migrate     # create the D1 schema in the local dev database
pnpm dev            # http://localhost:3000
```

Scripts live in `package.json`. The contact form works end to end locally with no extra
setup: Turnstile uses its always-pass test keys, submissions persist to the local D1, and
the email goes through the emulated `send_email` binding.

## How it works

- **Content** is data in [`src/content/site.ts`](src/content/site.ts) (incl. the hardcoded
  projects list); edit copy there, not in JSX.
- **Contact flow** ([`src/server/contact.ts`](src/server/contact.ts)): validate →
  verify Turnstile → store in D1 → notify via `SEND_EMAIL` (with `Reply-To` set to the
  sender). Storage and email degrade gracefully when a binding is absent.

## Configuration

Bindings and non-secret vars are in [`wrangler.jsonc`](wrangler.jsonc); secrets via
`wrangler secret put`; local secrets in `.dev.vars` (see `.dev.vars.example`).

| Name                                          | Kind         | Purpose                                                              |
| --------------------------------------------- | ------------ | -------------------------------------------------------------------- |
| `DB`                                          | binding      | D1 database (contact submissions)                                    |
| `SEND_EMAIL`                                  | binding      | Email Routing send binding                                           |
| `CONTACT_NOTIFY_EMAIL`                        | secret       | Inbox that receives enquiries (a verified Email Routing destination) |
| `CONTACT_FROM_EMAIL`                          | var          | "From" address — must be on an Email-Routing-enabled domain          |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | var / secret | Turnstile keys (fall back to test keys)                              |
| `FLAGS`                                       | binding      | Cloudflare Flagship, app `emju-site` (see "Feature flags")           |

### Feature flags

Flags live in Cloudflare Flagship, app `emju-site`. The site reads them once per page load in
[`src/server/flags.ts`](src/server/flags.ts); each falls back to the default in
[`src/lib/flags.ts`](src/lib/flags.ts) when the binding is absent or the flag is not set.

| Flag         | Default | What it does                                                                  |
| ------------ | ------- | ----------------------------------------------------------------------------- |
| `demos-page` | off     | Shows the Demos link in the header and footer. `/demos` is served either way. |

`demos-page` is a launch switch: once the page has launched, set its default to on in Flagship
and in `src/lib/flags.ts`, or remove the flag and the check.

The `emju_preview` cookie is passed to Flagship as the `preview` attribute, so a targeting rule
such as `preview equals <token>` turns a flag on for whoever holds the cookie. Set it in the
browser's dev tools; the token lives only in the Flagship rule.

In local dev the binding reads a local flag store, which starts empty, so every flag answers its
default. To try a flag on:

```bash
pnpm exec wrangler flagship flags create 99dad3f5-1367-4c5f-88fb-82ba78461a06 demos-page --local --default on
pnpm exec wrangler flagship flags pull 99dad3f5-1367-4c5f-88fb-82ba78461a06   # or copy the real ones
```

## Deploy

```bash
wrangler d1 create emju-db     # paste the database_id into wrangler.jsonc, then:
pnpm db:migrate:prod           # apply migrations to the remote D1
wrangler login && pnpm deploy
```

Also: enable Email Routing on your domain and verify the destination inbox, then add a real
Turnstile site/secret key pair (`wrangler secret put TURNSTILE_SECRET_KEY`).

---

EMJU Education & Technology Services, Pvt Ltd — registered company in Bangalore, KA, India.
