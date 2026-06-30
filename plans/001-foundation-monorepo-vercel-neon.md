# Plan 001: Scaffold The Bun/Turborepo/Vercel/Neon Foundation

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: This plan was written when `diet-app/` contained only `.agents/skills/`, `skills-lock.json`, and advisor-authored plans, and was not a git repository. Before implementation, confirm you are working in the intended product repo. If a monorepo already exists, compare it to the "Current state" and "Target structure" sections before changing anything.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED
- **Depends on**: none
- **Category**: dx, infrastructure, foundation
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

Every later plan assumes a consistent TypeScript workspace with shared packages, Expo mobile, Next.js web/admin, Hono API routes, Vercel Workflows, Neon Postgres, Drizzle migrations, and repeatable verification commands. Vercel plus Neon is the faster MVP path because it avoids custom infrastructure while preserving a production-shaped backend, preview environments, background workflows, and managed Postgres.

## Current State

Relevant files:

- `skills-lock.json` — records project-local agent skills.
- `.agents/skills/improve/SKILL.md` — planning workflow used to generate these plans.
- `.agents/skills/grill-me/SKILL.md` — interview workflow used before this plan set.
- `plans/` — advisor-authored implementation plans.

There is no implementation code yet:

- No root `package.json`.
- No `apps/mobile`.
- No `apps/web`.
- No `apps/api`.
- No `packages/domain`.
- No Vercel configuration.
- No Neon/Drizzle setup.
- No CI.

Target structure:

```text
diet-app/
├── apps/
│   ├── mobile/              # Expo React Native app
│   ├── web/                 # Next.js landing, pricing, admin
│   └── api/                 # Hono routes deployed on Vercel
├── packages/
│   ├── domain/              # Zod schemas, domain types, pure rules
│   ├── db/                  # Drizzle schema, migrations, seed/import helpers
│   ├── sync/                # Local-first sync contracts and merge helpers
│   ├── api-client/          # Hono RPC client wrapper
│   ├── ui/                  # shadcn-inspired RN/web tokens and primitives
│   ├── analytics/           # PostHog event names and helpers
│   └── config/              # shared tsconfig/eslint/tailwind/nativewind config
├── workflows/
│   ├── ai-scan/             # Vercel Workflow for AI scans
│   ├── export-data/         # Vercel Workflow for data exports
│   ├── delete-account/      # Vercel Workflow for account deletion
│   └── food-imports/        # Vercel Workflow or scripts for imports
├── services/
│   ├── ai/                  # AI SDK/OpenRouter adapters
│   ├── food-imports/        # USDA/Open Food Facts import mapping
│   └── email/               # transactional email adapters
├── plans/
├── vercel.json
└── package.json
```

## Commands You Will Need

These commands should exist by the end of this plan.

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Develop | `bun dev` | starts mobile, web, and API dev targets |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test` | exit 0 |
| Vercel check | `bun run vercel:check` | validates Vercel build/config locally where possible |
| DB generate | `bun run db:generate` | Drizzle can generate migrations from schema |
| DB migrate | `bun run db:migrate` | local/branch Neon-compatible Postgres migrations apply once with advisory lock |

## Scope

**In scope**:

- Root workspace files: `package.json`, `bunfig.toml`, `turbo.json`, `tsconfig.base.json`, `.gitignore`, `.env.example`, `README.md`, `vercel.json`.
- App scaffolds: `apps/mobile`, `apps/web`, `apps/api`.
- Shared package scaffolds: `packages/domain`, `packages/db`, `packages/sync`, `packages/api-client`, `packages/ui`, `packages/analytics`, `packages/config`.
- Workflow scaffolds: `workflows/ai-scan`, `workflows/export-data`, `workflows/delete-account`, `workflows/food-imports`.
- Service scaffolds: `services/ai`, `services/food-imports`, `services/email`.
- Local development support: Docker Compose Postgres or documented Neon local/branch workflow.
- CI skeleton: `.github/workflows/ci.yml`.

**Out of scope**:

- Real food logging, onboarding, auth, AI, billing, or sync behavior.
- Production Vercel project creation if credentials are unavailable.
- Real nutrition data import.
- Real subscription integration.
- Any custom cloud infrastructure, OpenSearch, Kubernetes, Temporal, or microservice setup.

## Git Workflow

- Branch: `advisor/001-foundation-monorepo-vercel-neon`.
- Commit in logical units: workspace scaffold, apps, packages/workflows, Neon/local DB, Vercel config, CI/docs.
- Do not push or open a PR unless instructed.
- If the repo is still not a git repository, skip branch creation and note that in the plan status update.

## Steps

### Step 1: Create The Bun Workspace

Create a root `package.json` using Bun workspaces for:

- `apps/*`
- `packages/*`
- `services/*`
- `workflows/*`

Add scripts:

- `dev`: runs web, mobile, and API dev tasks through Turbo.
- `typecheck`: runs TypeScript checks across workspaces.
- `lint`: runs ESLint across TypeScript/React code.
- `test`: delegates to `bun test`.
- `vercel:check`: validates Vercel config/build locally where possible.
- `db:generate`: runs Drizzle Kit generation.
- `db:migrate`: runs a migration script that uses a Postgres advisory lock.

Add `turbo.json` with task boundaries for `dev`, `typecheck`, `lint`, `test`, `build`, and `vercel:check`.

**Verify**: `bun install` -> exit 0.

### Step 2: Add Shared Configuration

Create `tsconfig.base.json` with strict TypeScript settings. In `packages/config`, add shared config exports for:

- TypeScript.
- ESLint.
- Tailwind/NativeWind tokens.
- Test setup conventions.

Prefer one shared config package over copying settings across apps and services.

**Verify**: `bun run typecheck` -> exit 0 or fails only because app/package entrypoints do not exist yet. If it fails for missing entrypoints, continue and re-run after Step 5.

### Step 3: Scaffold The Expo Mobile App

Create `apps/mobile` with Expo managed workflow, TypeScript, and Expo Router. Configure it for EAS Dev Client rather than Expo Go-only assumptions.

Add placeholder routes:

- `/(public)/welcome`
- `/(public)/pricing`
- `/(auth)/sign-in`
- `/(auth)/sign-up`
- `/(onboarding)/goal`
- `/(onboarding)/safety`
- `/(app)/diary`
- `/(app)/progress`
- `/(app)/settings`

Add placeholder environment handling for public mobile env vars only. Do not add real secrets to the app.

**Verify**: workspace typecheck for mobile -> exit 0.

### Step 4: Scaffold The Next.js Web/Admin App

Create `apps/web` with Next.js App Router, TypeScript, Tailwind, and a shadcn-inspired component setup. This web app owns:

- Public landing page.
- Public pricing page.
- Minimal protected admin web app.
- Future SEO calculators.

Add placeholder routes:

- `/`
- `/pricing`
- `/auth/sign-in`
- `/admin`
- `/admin/jobs`
- `/admin/foods`
- `/admin/users`

**Verify**: workspace typecheck for web -> exit 0.

### Step 5: Scaffold The Vercel Hono API App

Create `apps/api` with a Hono app that can run locally and deploy to Vercel serverless/edge-compatible functions.

Add:

- `/health`
- `/v1/health`
- Hono RPC-compatible app export.
- Vercel function entrypoint.

Use Node-compatible runtime unless the implementation proves every required dependency works on the Edge runtime. Neon, Better Auth, Drizzle, and AI SDK integrations are often simpler on Node runtime.

**Verify**: API typecheck passes and local API dev command returns health response.

### Step 6: Scaffold Shared Packages

Create minimal package entrypoints and smoke tests:

- `packages/domain`: exports a version constant and placeholder Zod schema.
- `packages/db`: exports placeholder Drizzle schema module and migration helper.
- `packages/sync`: exports placeholder sync types.
- `packages/api-client`: exports placeholder Hono RPC client factory.
- `packages/ui`: exports tokens and one placeholder `Button`.
- `packages/analytics`: exports event-name constants.
- `packages/config`: exports config helpers.

Each package should compile independently.

**Verify**: `bun run typecheck` -> exit 0.

### Step 7: Scaffold Vercel Workflows

Create placeholder workflow packages or modules for:

- AI scan processing.
- Data export generation.
- Account deletion.
- Food imports.

Each workflow should:

- Accept a typed input schema from `packages/domain`.
- Import shared services instead of duplicating logic.
- Be runnable in local/test mode with mock dependencies.

Do not implement business logic yet.

**Verify**: `bun run typecheck` -> exit 0.

### Step 8: Add Vercel And Neon Configuration

Add:

- `vercel.json` with build/output settings for web/API if needed.
- `.env.example` with Vercel/Neon env var names.
- `packages/db/drizzle.config.ts` or equivalent.

Environment variables should include placeholders for:

- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED` if Neon migrations require it.
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `POSTHOG_KEY`
- `SENTRY_DSN`
- `OPENROUTER_API_KEY`
- `BLOB_READ_WRITE_TOKEN` or equivalent Vercel Blob token if used.
- `EMAIL_PROVIDER_API_KEY`

Use placeholder values only.

**Verify**: `bun run vercel:check` -> validates local config/build where possible.

### Step 9: Add Local Postgres And Advisory-Locked Drizzle Migrations

Add local Postgres with Docker Compose or document use of a Neon branch for local development. The migration runner must:

- Connect through a migration-safe Postgres URL.
- Use `pg_advisory_lock` before applying Drizzle migrations.
- Release the lock in `finally`.
- Be idempotent across serverless/concurrent startup attempts.

This preserves the preference for automatic/startup-safe migrations while making race behavior explicit.

**Verify**: start local Postgres or connect to a Neon dev branch, then run `bun run db:migrate` -> exit 0.

### Step 10: Add CI

Create `.github/workflows/ci.yml` with:

- Bun install/cache.
- `bun run typecheck`.
- `bun run lint`.
- `bun test`.
- `bun run vercel:check`.

Do not require production Vercel or Neon secrets for pull-request CI. Use local config validation and mocked env vars where possible.

**Verify**: run the same commands locally -> all exit 0.

### Step 11: Document The Developer Workflow

Create root `README.md` with:

- Product summary.
- Stack summary.
- Setup commands.
- Environment variables.
- Local Postgres or Neon branch instructions.
- Mobile/web/API dev commands.
- Vercel preview/deploy notes.
- Verification commands.
- Link to `plans/README.md`.

**Verify**: a new developer can follow the README from a clean checkout to `bun install && bun dev`.

## Test Plan

- Add one smoke test per shared package proving test discovery works.
- Add one API health test.
- Add one web route smoke test if cheap.
- Add one mobile utility smoke test if the Expo setup supports it without simulator dependencies.
- CI must run the same test command.

## Done Criteria

- [ ] Root Bun/Turbo workspace exists and matches the documented monorepo shape.
- [ ] `apps/mobile`, `apps/web`, and `apps/api` exist.
- [ ] `workflows/*` placeholders exist for AI scans, exports, deletes, and imports.
- [ ] `packages/*` placeholders compile independently.
- [ ] `bun install` exits 0.
- [ ] `bun dev` starts documented dev targets.
- [ ] `bun run typecheck` exits 0.
- [ ] `bun run lint` exits 0.
- [ ] `bun test` exits 0.
- [ ] `bun run vercel:check` exits 0 or documents credential-free local limitations.
- [ ] Local Postgres or Neon branch migrations run with advisory lock.
- [ ] `.env.example` documents required variables without real secrets.
- [ ] CI workflow runs install, typecheck, lint, tests, and Vercel check.
- [ ] `plans/README.md` status row for Plan 001 is updated.

## STOP Conditions

Stop and report if:

- A monorepo already exists with a materially different structure.
- Bun cannot support the selected Expo/Vercel tooling without switching core runtime/package-manager assumptions.
- Hono cannot deploy cleanly through Vercel with the required Better Auth/Drizzle dependencies.
- Neon branching/local development cannot support the migration workflow.
- Drizzle migrations cannot be made safe with an advisory lock.
- Any step would require committing secrets, real `.env` values, or generated credentials.
- A package manager other than Bun is already established before this plan begins.

## Maintenance Notes

- Keep app/service code thin. Domain rules, schemas, and shared contracts belong in packages.
- Prefer Vercel-native primitives for MVP speed: Vercel Functions, Vercel Workflows, Vercel Blob, Vercel previews, and Neon Postgres.
- Reviewers should scrutinize generated scaffold churn and confirm no secrets or local machine paths are committed.
- Future plans assume the command names in this plan exist exactly as documented.
