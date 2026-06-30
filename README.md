# Diet App

Nutrition tracking MVP monorepo: Expo mobile, Next.js web/admin, Hono API on Vercel, Neon Postgres, and shared TypeScript packages.

## Stack

- **Runtime / package manager**: Bun workspaces + Turborepo
- **Mobile**: Expo (managed workflow, Expo Router, EAS Dev Client ready)
- **Web**: Next.js App Router + Tailwind
- **API**: Hono on Vercel (Node runtime)
- **Database**: Neon-compatible Postgres + Drizzle ORM
- **Workflows**: Vercel Workflow placeholders under `workflows/`

## Prerequisites

- [Bun](https://bun.sh) 1.2+
- [Docker](https://www.docker.com/) (optional, for local Postgres)
- Node 20+ recommended for tooling compatibility

## Setup

```bash
bun install
cp .env.example .env
docker compose up -d   # optional local Postgres (host port 5434)
bun run db:generate
bun run db:migrate
```

### Neon branch alternative

Create a Neon dev branch and set `DATABASE_URL` / `DATABASE_URL_UNPOOLED` in `.env`, then run `bun run db:migrate`.

## Development

```bash
bun dev
```

| App | Command | URL |
|-----|---------|-----|
| Web | `bun run --filter @diet-app/web dev` | http://localhost:3000 |
| API | `bun run --filter @diet-app/api dev` | http://localhost:3001 |
| Mobile | `bun run --filter @diet-app/mobile dev` | Expo dev server |

## Verification

```bash
bun run typecheck
bun run lint
bun test
bun run vercel:check
bun run db:migrate
```

## Environment variables

See [`.env.example`](./.env.example) for required placeholders. Never commit real secrets.

## Project layout

```text
apps/mobile     Expo app
apps/web        Next.js landing, pricing, admin
apps/api        Hono API (Vercel)
packages/*      Shared domain, db, sync, ui, analytics, config
services/*      AI, food imports, email adapters
workflows/*     Vercel workflow placeholders
```

## Vercel deploy notes

- Root [`vercel.json`](./vercel.json) routes `/api/*` to the Hono handler and other paths to Next.js.
- Preview deploys use branch env vars from Vercel project settings.
- Migrations use a Postgres advisory lock (`packages/db/scripts/migrate.ts`) for safe concurrent startup.

## Plans

Implementation plans live in [`plans/README.md`](./plans/README.md).
