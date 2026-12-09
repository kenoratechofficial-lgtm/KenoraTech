# Project Structure and Secret Configuration

## Client and server boundaries

This project stays as one Next.js App Router application. Next.js owns the route tree, so page and API route files remain under `app/`; API handlers are the server boundary and pages/components are server-rendered by default.

- `app/` — routes, metadata, server-rendered pages and `app/api/**` server handlers.
- `components/` — reusable UI. Components with a `"use client"` directive run in the browser; other components are Server Components unless they are imported by a Client Component.
- `lib/` — business/data services. Database, authentication, mail, media storage and leadership modules are server-only. Shared presentation data and utilities remain importable by UI code.
- `data/` — admin view models and static configuration.
- `assets/` and `public/` — bundled and publicly served static media.
- `secrets/` — local-only environment files; this directory must never contain files with live values that are tracked by Git.

This keeps browser code and credentials in distinct boundaries while retaining the existing Next.js routes and deployment model. Do not use a `NEXT_PUBLIC_` prefix for secrets; Next.js makes those variables available to browser bundles.

## Local environment

1. Copy `secrets/.env.example` to `secrets/.env.local`.
2. Fill in only the values needed for your local services. Do not commit `.env.local`.
3. Run `npm run dev`, `npm run build` or `npm start`. The scripts use `scripts/run-next.mjs` to load `secrets/.env.local` with Node's env-file option when that file exists, then start Next.js. Values already supplied by the shell take precedence.

The template lists the variables currently read by the project: MongoDB, admin authorization, Cloudinary and SMTP. Keep the template blank; put real credentials only in the ignored local file.

## Deployment

Production deployments should set secrets in the hosting provider's encrypted environment-variable/secret settings, not commit or upload `secrets/.env.local`. The Next scripts still accept provider-supplied environment variables; the optional local file allows the same scripts to work for developers. On Cloudflare, use the platform's server-side secret bindings and confirm the selected Next.js adapter exposes them to the Node-compatible server runtime.

