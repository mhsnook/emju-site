# EMJU site

Marketing "business card" site for **EMJU Education & Technology Services, Pvt Ltd** — a
front page and a contact page. No auth.

## Stack

TanStack Start (React 19) + TanStack Router · Tailwind v4 + daisyUI v5 · self-hosted
Atkinson Hyperlegible / Instrument Serif / Instrument Sans · Vitest + scenetest · oxlint +
oxfmt. Deployed to **Cloudflare Workers**, leaning on Cloudflare primitives throughout:

- **D1** (`DB` binding) for contact submissions and edited site copy, via Drizzle ORM
- **Access** in front of the content admin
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
| `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD`           | secret       | The Access application in front of the admin (see "Content admin")   |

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

## Content admin

The copy on `/demos` can be edited in a browser at `/admin`, without a deploy.

- **Code is the default.** `src/content/demos.ts` is what the page shows until something is
  published over it. A published document replaces the page's copy, or one app's copy, whole.
- **Schemas** for each kind of document are zod schemas in `src/lib/content/`, listed in
  `src/lib/content/registry.ts`. The admin's forms are built from them, through
  `z.toJSONSchema()` and react-jsonschema-form's daisyUI theme. Adding a field to a schema adds
  it to the form. Adding a content type is a schema and an entry in the registry.
- **Storage** is two D1 tables: `content_documents` (one row per document and status: draft,
  published, archived) and `content_revisions` (every version, never changed). Each save writes
  both in one batch.
- **Draft, publish, unpublish.** Saving makes a draft. Publishing is a separate button. "Show my
  drafts on the site" sets a cookie that makes the real pages show your drafts, for you only.
  Unpublishing puts the code's copy back.
- **When a schema changes** and a stored document no longer fits it, the site keeps serving the
  newest published version that does fit, or the code's copy. The admin marks the document and
  lists what doesn't fit, so it can be fixed and published again.
- **Reads** go through the `getContent` server function. Published copy is cached in each Worker
  isolate for a minute, so most page views make no D1 query; after publishing, every visitor
  sees the change within a minute.

### Signing in

The admin is behind Cloudflare Access, on its own hostname, `admin.emju.in`. The Worker checks
the Access token on every admin read and write, so the admin's server functions refuse anyone
who did not come through Access, whatever hostname they are called on. A separate hostname is
needed because the admin's server functions are served at `/_serverFn/…`, which an Access
application scoped to the path `/admin` would not cover.

To set it up:

1. **One-time PIN.** Zero Trust → Integrations → Identity providers → Add new identity provider
   → One-time PIN (skip if it is already listed).
2. **The Access application.** Zero Trust → Access controls → Applications → Create new
   application → Self-hosted and private. Add a public hostname: subdomain `admin`, domain
   `emju.in`. Add an Allow policy: Include → Emails → your address; pick One-time PIN as the
   login method. Under Additional settings → Cookie settings, set the Same Site attribute to
   Strict, so another site cannot make your browser send a signed-in request to the admin.
   Create it.
3. **Two values for the Worker.** The Audience tag is on the application's Additional settings
   ("Application Audience (AUD) Tag"). The team domain is under Zero Trust → Settings → Team
   name and domain. Then:

   ```bash
   pnpm exec wrangler secret put ACCESS_TEAM_DOMAIN   # https://<team>.cloudflareaccess.com
   pnpm exec wrangler secret put ACCESS_AUD           # the Audience tag
   ```

4. **The hostname.** Workers & Pages → emju-site → Settings → Domains & Routes → Add → Custom
   domain → `admin.emju.in`. Do this after step 2, so the hostname is never up without Access.
   The admin then lives at `https://admin.emju.in/admin`.
5. **workers.dev and preview URLs** are other hostnames, not covered by the application in
   step 2. The admin refuses them anyway, since their tokens carry a different Audience tag.

Without both secrets the admin refuses everyone. Under `pnpm dev` with neither set, it signs
you in as `dev@localhost`, so the admin works locally with no setup beyond `pnpm db:migrate`.

## Deploy

```bash
wrangler d1 create emju-db     # paste the database_id into wrangler.jsonc, then:
pnpm db:migrate:prod           # apply migrations to the remote D1 (incl. the content tables)
wrangler login && pnpm deploy
```

Also: enable Email Routing on your domain and verify the destination inbox, then add a real
Turnstile site/secret key pair (`wrangler secret put TURNSTILE_SECRET_KEY`).

---

EMJU Education & Technology Services, Pvt Ltd — registered company in Bangalore, KA, India.
