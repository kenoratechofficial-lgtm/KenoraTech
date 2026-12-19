# Frontend, Backend and Shared Code

## Source layout

The frontend lives in `client/`, the backend lives in `server/`, and common types and browser-safe helpers live in `shared/`. Next.js serves the pages and HTTP endpoints together. Install dependencies and run commands from the repository root.

```text
client/
  public/                   Logos, favicons and public images
  src/
    app/                    Pages, layouts, metadata and Next.js route adapters
    assets/                 Bundled images
    components/             Public and admin components
    data/                   Frontend view models
    lib/                    UI helpers and presentation content
  next.config.ts
  package.json              Next.js workspace and its runtime dependencies
  postcss.config.mjs
  tailwind.config.ts
  tsconfig.json
  vercel.json               Vercel framework and build settings
server/
  secrets/                  Environment template and ignored local credentials
  src/
    config/                 Database connection configuration
    media/                  Image validation, optimization and storage
    middleware/             Admin authorization
    models/                 Database document types
    routes/                 HTTP request handlers
    services/               Portfolio, careers, appointments, mail and other domain logic
    types/                  Server declaration files
    validators/             Request validation
shared/
  types/                    Shared API data types
  appointments.ts           Appointment types and allowed values
  leadership-media.ts       Browser-safe portrait URL helpers
  product-tour.ts           Tour types, platform values and image URL helpers
  traffic-source.ts         Shared traffic attribution
scripts/                    Development, build and asset scripts
tests/                      Browser and database integration tests
```

The `@/` alias resolves to `client/src/`, `@server/` resolves to `server/src/`, and `@shared/` resolves to `shared/`. Backend modules use the `server-only` guard. ESLint prevents backend and shared modules from depending on frontend modules.

## Routing and runtime

Next.js discovers routes in `client/src/app/`. API adapters in `client/src/app/api/` export the request handlers from `server/src/routes/api/`. The Product Tour image route delegates to `server/src/routes/product-tour/media/`. Route configuration stays in the adapters for Next.js to analyze at build time.

Server Components in `client/src/` can call backend services during server rendering. Components with a `"use client"` directive use HTTP requests and shared types. Credentials and database access stay in backend modules.

The repository uses an npm workspace for the Next.js application and one lockfile at the repository root. The root scripts load local credentials and run the application from `client/`. The generated build is stored in `client/.next/`.

## Commands

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run build
npm test
npm start
```

## Local environment

1. Copy `server/secrets/.env.example` to `server/secrets/.env.local`.
2. Fill in only the values needed for your local services. Do not commit `.env.local`.
3. Run `npm run dev`, `npm run build` or `npm start`. The scripts use `scripts/run-next.mjs` to load `server/secrets/.env.local` with Node's env-file option when that file exists, then start Next.js from `client/`. Values already supplied by the shell take precedence.

The template lists the variables currently read by the project: MongoDB, admin authorization, Cloudinary and SMTP. Keep the template blank; put real credentials only in the ignored local file.

## Deployment

Production deployments should set secrets in the hosting provider's encrypted environment-variable settings. Keep `server/secrets/.env.local` local. The Next scripts accept provider-supplied environment variables.

Vercel uses `client/` as the application root and includes `server/` and `shared/` in the build. It runs the workspace's `npm run build` and collects `.next/` relative to that root. Next.js traces backend dependencies from the repository root. For local development or a Node.js host, run `npm run build` and `npm start` from the repository root. See [deployment settings](../DEPLOYMENT.md#vercel).

