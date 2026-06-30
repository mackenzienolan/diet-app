# Plan 002: Define Shared Domain, Schemas, And Database Models

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plan 001 is complete and the repo contains `packages/domain`, `packages/db`, `packages/sync`, `apps/api`, and local Postgres/Drizzle commands.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md`
- **Category**: architecture, data-model, contracts
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

The product is trust-first, so the data model must preserve provenance, confidence, nutrition snapshots, and user consent from day one. If food logs only store a mutable food ID, later database corrections could rewrite history and break user trust. This plan creates shared schemas that mobile, API, workers, and admin all use, reducing contract drift.

## Current State

After Plan 001, expected files exist but only as scaffolds:

- `packages/domain` — placeholder domain exports.
- `packages/db` — placeholder Drizzle schema and migration helpers.
- `packages/sync` — placeholder sync types.
- `apps/api` — Hono API skeleton deployed through Vercel Functions.

The product decisions that shape this plan:

- Beachhead user is a consistent weight-loss tracker.
- MVP includes manual/search/barcode/AI logging, safe goals, progress, and local-first sync.
- MVP food sources are USDA FoodData Central, Open Food Facts, user-private foods, and AI estimates.
- Public community corrections, household planning, coach dashboards, and wearables are out of scope.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test packages/domain packages/db packages/sync` | all tests pass |
| DB generate | `bun run db:generate` | creates/updates Drizzle migration |
| DB migrate | `bun run db:migrate` | applies locally with advisory lock |

## Scope

**In scope**:

- `packages/domain/src/**`
- `packages/db/src/**`
- `packages/db/drizzle/**` or equivalent migration directory.
- `packages/sync/src/**`
- Tests for the new schemas and pure rules.

**Out of scope**:

- API routes beyond schema imports.
- Mobile UI.
- Data import implementations.
- AI provider calls.
- Admin UI.
- Billing.

## Git Workflow

- Branch: `advisor/002-domain-schemas-database-models`.
- Commit in logical units: domain schemas, DB schema/migrations, sync contracts, tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define Domain Vocabulary And Identifier Strategy

In `packages/domain`, define branded ID types or strongly named string aliases for:

- `UserId`
- `DeviceId`
- `FoodItemId`
- `FoodLogEntryId`
- `FoodServingUnitId`
- `GoalProfileId`
- `AiScanId`
- `WeightCheckInId`
- `SubscriptionEntitlementId`

Use UUID-compatible string IDs unless Plan 001 established a different ID standard. Keep the domain package framework-free.

**Verify**: `bun test packages/domain` -> ID schema tests pass.

### Step 2: Define Nutrition And Serving Schemas

Create Zod schemas for:

- `MacroNutrients`: calories, protein grams, carbohydrate grams, fat grams.
- `MicroNutrients`: optional fiber, sugar, saturated fat, sodium, and common vitamins/minerals.
- `ServingUnit`: name, grams multiplier when known, household measure when applicable.
- `NutritionPerServing`: serving quantity, serving unit, macros, optional micros.
- `NutritionSnapshot`: immutable values saved onto log entries.

Rules:

- Calories and grams must be non-negative.
- Avoid fake precision in types: allow decimals, but UI later decides display rounding.
- Sodium and micronutrients are optional for MVP because source coverage varies.

**Verify**: unit tests reject negative values and accept missing optional micronutrients.

### Step 3: Define Food Source And Confidence Schemas

Create enums/schemas:

- `FoodSourceType`: `usda`, `open_food_facts`, `user_private`, `ai_estimate`, `manual_quick_add`.
- `VerificationLevel`: `public_database`, `barcode_public`, `user_private`, `estimated`.
- `ConfidenceLabel`: `high`, `medium`, `low`, `unknown`.
- `FoodTrustMetadata`: source type, source external ID, source URL if available, imported at, confidence label, verification level.

Make source metadata required on public/searchable foods and saved AI entries.

**Verify**: tests confirm a `FoodItem` without source metadata is invalid unless it is a private/manual item with explicit private source.

### Step 4: Define Core Domain Schemas

Create schemas for:

- `UserProfile`: auth user ID, display name, birth year/date handling, sex field if collected, height, current locale.
- `GoalProfile`: goal type, target calories, macro targets, activity level, pace, safety warnings acknowledged.
- `FoodItem`: name, brand, barcode, serving units, nutrition, trust metadata, searchable flag.
- `FoodLogEntry`: user, local date, logged at, meal group, source, quantity, serving unit, nutrition snapshot, confidence metadata.
- `AiScan`: user, image status, detected draft items, final logged entry IDs, provider/model metadata, cost estimate.
- `WeightCheckIn`: date, weight, unit, source.
- `Entitlement`: free/premium/beta flags and scan limits.

Meal groups for MVP:

- `breakfast`
- `lunch`
- `dinner`
- `snack`
- `custom`

**Verify**: schema parse tests cover one valid object for each core schema.

### Step 5: Implement Safety Calculation Schemas And Pure Rules

Add pure functions in `packages/domain` for:

- Basal metabolic estimate input validation.
- Goal pace validation.
- Minimum calorie floor validation.
- Awareness/gentle mode settings.
- Macro target sanity checks.

Do not hardcode medical claims in comments. Use conservative placeholders and mark them as requiring expert review before public launch.

Expected behavior:

- Reject unsafe aggressive deficits.
- Allow non-weight-loss awareness mode.
- Return structured warnings rather than throwing for user-facing goal conflicts.

**Verify**: tests cover safe target, unsafe target, awareness mode, and missing required health inputs.

### Step 6: Create Drizzle Tables

In `packages/db`, create Drizzle schema for:

- `users`
- `devices`
- `goal_profiles`
- `food_items`
- `food_serving_units`
- `food_log_entries`
- `ai_scans`
- `weight_check_ins`
- `sync_cursors`
- `deleted_records`
- `subscription_entitlements`

Implementation requirements:

- Use `created_at`, `updated_at`, and nullable `deleted_at` where sync needs tombstones.
- Store nutrition snapshots as typed JSON or normalized columns; choose one and document why.
- Keep `food_log_entries` independent of current `food_items` values by storing snapshots.
- Add indexes for user/date diary reads and food search lookup fields.
- Add unique index for barcode where present and source permits uniqueness.

**Verify**: `bun run db:generate` -> migration generated; `bun run db:migrate` -> exit 0 locally.

### Step 7: Define Sync Contracts

In `packages/sync`, define:

- `SyncableEntityName`
- `ClientMutationEnvelope`
- `PushChangesRequest`
- `PushChangesResponse`
- `PullChangesRequest`
- `PullChangesResponse`
- `SyncConflict`
- `DeletedRecord`

MVP sync strategy:

- Stable client-generated IDs.
- `updatedAt` and `deletedAt` tombstones.
- Server conflict rules documented per entity.
- Last-write-wins only for safe user-owned drafts/settings.
- Server rejects unsafe goal updates and malformed nutrition snapshots.

**Verify**: sync contract tests serialize/parse representative push and pull payloads.

### Step 8: Add Seed Constants For Source Labels

Create source-label constants used by UI later:

- `USDA`
- `Open Food Facts`
- `User private`
- `AI estimate`
- `Manual quick add`

Each label should include:

- Short display label.
- Help text.
- Relative trust ranking.
- Whether it is searchable publicly.

**Verify**: tests assert all `FoodSourceType` enum values have a display label.

## Test Plan

- `packages/domain` tests for schema parsing, invalid nutrition, source metadata, goal safety, and gentle mode.
- `packages/db` tests for schema exports and migration generation if the repo supports migration tests.
- `packages/sync` tests for push/pull payload parsing and tombstone handling.
- Use table-driven tests for source labels and safety rules.

## Done Criteria

- [ ] Shared Zod schemas exist for user profile, goals, foods, logs, AI scans, weight check-ins, and entitlements.
- [ ] Drizzle schema exists for all MVP tables.
- [ ] Food log entries include immutable nutrition snapshots.
- [ ] Food source and confidence metadata are required where appropriate.
- [ ] Safe goal pure rules exist and have tests.
- [ ] Sync request/response contracts exist and have tests.
- [ ] `bun run typecheck` exits 0.
- [ ] `bun run lint` exits 0.
- [ ] `bun test packages/domain packages/db packages/sync` exits 0.
- [ ] `bun run db:generate` and `bun run db:migrate` exit 0 locally.
- [ ] `plans/README.md` status row for Plan 002 is updated.

## STOP Conditions

Stop and report if:

- Plan 001 did not create the expected workspace and DB commands.
- There is disagreement about collecting age/sex/height/weight fields that changes safety calculations.
- Legal review forbids use of the chosen public food sources.
- Drizzle cannot model the required JSON/snapshot fields cleanly.
- Sync requires multi-user household collaboration before MVP, which contradicts the selected MVP scope.

## Maintenance Notes

- Future household planning should extend the domain with household ownership without rewriting solo diary entries.
- Future community corrections should add moderation tables rather than changing private food semantics.
- Reviewers should scrutinize any model that can mutate historical nutrition snapshots.
