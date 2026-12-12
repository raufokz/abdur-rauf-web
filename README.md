# Abdur Rauf website (Next.js + TypeScript + Sanity)

The production website for **Abdur Rauf**. Built with Next.js 16 (App Router),
TypeScript, Tailwind CSS and Sanity as the headless CMS. Content is fetched from
the Sanity project `j8yaifp5` (dataset `production`).

This is a standalone repository: `package.json` lives at the repo root, so
Vercel detects it as a Next.js project automatically.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Run the site at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run check` | Lint, content rules, types, tests, build, `test:site` and `test:e2e` |
| `npm run test:site` | Start the built site and compare it with the old one (needs `SANITY_FIXTURE=1` or content in Sanity) |
| `npm run test:e2e` | Browser tests of forms, games and accessibility, on the built site |
| `npm run seed:build` | Write the Sanity import file into the Studio folder |
| `npm run seed:fixture` | Write the same content to `.seed/`, for use with `SANITY_FIXTURE=1` |
| `npm run typegen` | Regenerate `src/sanity/types.ts` after changing the schema or a query |

To work without Sanity: `npm run seed:fixture`, then set `SANITY_FIXTURE=1` in
`.env.local`. Never set `SANITY_FIXTURE` on Vercel.

## Deploy on Vercel

Import `raufokz/abdur-rauf-web` at [vercel.com/new](https://vercel.com/new).
Framework preset **Next.js** is detected automatically; no build settings are
needed.

Environment variables (all optional for a first deploy):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Defaults to `j8yaifp5` |
| `NEXT_PUBLIC_SANITY_DATASET` | Defaults to `production` |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Defaults to `2025-01-01` |
| `NEXT_PUBLIC_SITE_URL` | Leave empty on Vercel; the project's production URL is used automatically |
| `NEXT_PUBLIC_GA_ID` | `G-RF2BMMG4GM` on Production if analytics should run |
| `SANITY_STUDIO_URL` | Where `/studio` should redirect (the separately hosted Studio) |
| `SANITY_REVALIDATE_SECRET` | Shared secret for the Sanity revalidate webhook |
| `RESEND_API_KEY`, `LEAD_FROM_EMAIL` | Enable email delivery for the lead form (otherwise Formspree fallback is used) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional shared spam limit |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional Cloudflare Turnstile spam check |

See [`.env.example`](./.env.example) for the full list.

## License

MIT, see [LICENSE](./LICENSE).
