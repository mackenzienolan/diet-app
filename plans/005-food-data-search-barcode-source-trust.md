# Plan 005: Implement Food Data Imports, Search, Barcode Lookup, And Source Trust

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 001 and 002 are complete. Plan 003 is helpful for mobile UI integration but not required for backend import/search work.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md`, `plans/002-domain-schemas-database-models.md`
- **Category**: data, search, trust
- **Planned at**: fc2ca84, 2026-06-30
- **Executed at**: worktree `plan005-b2f4da93`, branch `advisor/005-food-data-search-barcode-source-trust`

## Why This Matters

Food data quality is the product's trust moat. Users will abandon the app quickly if barcode scans fail silently, search returns duplicates without provenance, or source labels imply more confidence than the app has. This plan creates a low-cost MVP food-data pipeline using USDA and Open Food Facts, Postgres FTS/trigram search, and visible trust metadata.

## Current State

Expected after prior plans:

- `packages/domain` has food, nutrition, source, and confidence schemas.
- `packages/db` has Drizzle tables for `food_items` and serving units.
- `services/food-imports` exists as a placeholder.
- `apps/api` has a Hono skeleton deployed through Vercel Functions.

Selected technical/product constraints:

- Use USDA FoodData Central plus Open Food Facts.
- Use Postgres full-text search and trigram indexes first.
- Do not add OpenSearch, Meilisearch, Typesense, or paid food-data providers in MVP.
- User-private foods are allowed; public community submissions are deferred.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test services/food-imports apps/api packages/domain packages/db` | all tests pass |
| DB migrate | `bun run db:migrate` | search indexes apply locally |
| Import sample | documented sample import command | imports small fixture dataset |

## Scope

**In scope**:

- `services/food-imports/**`
- `apps/api/**` food search/barcode endpoints.
- `packages/db/**` search indexes/import metadata tables.
- `packages/domain/**` source-label refinements.
- `packages/api-client/**` food search/barcode client methods.
- `apps/mobile/**` search/barcode result UI only if Plan 003 is complete.

**Out of scope**:

- Full production-scale nutrition ingestion.
- Paid branded food provider integration.
- Public community food submissions.
- Admin correction dashboard beyond basic import metadata.
- AI photo logging.

## Git Workflow

- Branch: `advisor/005-food-data-search-barcode-source-trust`.
- Commit in logical units: schema/indexes, importers, API endpoints, mobile UI/client, tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Confirm Source Licenses And Attribution Requirements

Before importing data, document source constraints in code comments or `services/food-imports/README.md`:

- USDA FoodData Central import assumptions.
- Open Food Facts import/API assumptions.
- Attribution text required in app or settings.
- Any fields that must not be redistributed.

Do not proceed with production import if licensing is unclear. For development, use small fixtures that do not include restricted data.

**Verify**: importer README exists and names both sources plus attribution obligations.

### Step 2: Extend Food Tables For Imports And Search

Update Drizzle schema as needed:

- Add source external ID fields.
- Add normalized search name fields.
- Add `search_vector` or generated tsvector support if chosen.
- Add trigram index for name/brand fuzzy search.
- Add barcode index.
- Add import batch metadata table.

Search ranking should be able to prefer:

1. Exact barcode match.
2. Exact name/brand match.
3. Official/public source.
4. Recently used user item later in mobile.
5. Fuzzy text match.

**Verify**: `bun run db:generate` and `bun run db:migrate` -> exit 0.

### Step 3: Build USDA Fixture Importer

In `services/food-imports`, implement a USDA fixture importer first:

- Reads a small checked-in test fixture or documented local sample file.
- Maps food name, brand if present, serving/nutrition fields, source metadata.
- Validates output through `packages/domain` schemas.
- Upserts by source type and external ID.
- Records import batch status.

Do not download large datasets in tests.

**Verify**: sample import command imports fixture and reports inserted/updated/skipped counts.

### Step 4: Build Open Food Facts Fixture/Lookup Importer

Implement Open Food Facts support:

- Normalize barcode.
- Map product name, brand, serving size, nutrition per serving/per 100g as available.
- Mark source as `open_food_facts`.
- Confidence should reflect that data is public/community-maintained, not admin verified.
- Preserve source URL or product URL if available.

For MVP, support on-demand lookup by barcode before full bulk import.

**Verify**: tests cover valid product, missing nutrition, missing serving, and malformed barcode.

### Step 5: Implement Food Search Endpoint

Add Hono endpoint:

- `GET /v1/foods/search?q=&limit=`

Behavior:

- Validate query length and limit.
- Search public foods by normalized text using Postgres FTS/trigram.
- Return source labels, confidence, brand, serving summary, and calories/macros.
- Do not return private foods for other users.
- Leave room for client to merge local recent foods above server results.

**Verify**: API tests cover empty query rejection, successful search, typo-tolerant match if trigram is available, and source metadata in response.

### Step 6: Implement Barcode Lookup Endpoint

Add Hono endpoint:

- `GET /v1/foods/barcode/:barcode`

Behavior:

- Normalize barcode.
- Check local `food_items`.
- If absent, query Open Food Facts on demand when enabled.
- Cache successful result with source metadata.
- Return structured not-found response that mobile can use to create a private food.

Do not block barcode logging on AI or paid data providers.

**Verify**: API tests cover local hit, external fixture hit, not found, and invalid barcode.

### Step 7: Implement User-Private Food Creation Endpoint

Add endpoint:

- `POST /v1/foods/private`

Behavior:

- Requires authenticated user.
- Validates nutrition and serving.
- Marks source as `user_private`.
- Makes item visible only to owner.
- Supports optional barcode if user enters/scans one.

**Verify**: API tests confirm private foods do not appear for another user.

### Step 8: Wire Mobile Search And Barcode UI

If Plan 003 is complete, wire:

- Food search screen.
- Search result rows with `SourceBadge` and `ConfidenceBadge`.
- Barcode scanner route using Expo camera/barcode module.
- Barcode result confirmation screen.
- Not-found flow to private food creation.

Keep logging itself minimal if Plan 006 is not complete; this plan can return selected food to a placeholder add flow.

**Verify**: mobile tests or manual QA confirm source labels appear in search/barcode result screens.

### Step 9: Add Performance And Cost Guardrails

Add:

- Limit default search result count.
- Debounce search on mobile.
- Rate-limit barcode external lookup if the API layer has rate-limit support.
- Cache Open Food Facts lookups.
- Avoid full dataset import in CI.

**Verify**: tests or code review confirm endpoints cap `limit` and reject abusive query sizes.

## Test Plan

- Importer unit tests for USDA/Open Food Facts mapping.
- Domain validation tests for imported nutrition.
- API integration tests for search, barcode lookup, and private food access control.
- Search ranking tests with small seeded data.
- Mobile UI tests for source/confidence display where possible.

## Done Criteria

- [ ] Import README documents USDA/Open Food Facts usage and attribution considerations.
- [ ] Food schema supports source metadata, barcode, search indexes, and import batches.
- [ ] USDA fixture importer works.
- [ ] Open Food Facts barcode lookup/cache works.
- [ ] Food search endpoint returns source and confidence metadata.
- [ ] Barcode endpoint handles hit, external hit, invalid, and not-found cases.
- [ ] User-private food creation is authenticated and private.
- [ ] Search/barcode UI displays source/confidence labels if mobile shell exists.
- [ ] `bun run typecheck` exits 0.
- [ ] `bun run lint` exits 0.
- [ ] Targeted tests exit 0.
- [ ] `plans/README.md` status row for Plan 005 is updated.

## STOP Conditions

Stop and report if:

- Source licensing/attribution is unclear enough that importing data could create legal risk.
- Postgres FTS/trigram is unavailable in the chosen Postgres environment.
- Open Food Facts availability or API terms conflict with the intended use.
- Barcode scanning requires native Expo configuration not allowed by Plan 001/003 setup.
- Search performance is unusable on fixture-sized data due to schema/index design.

## Maintenance Notes

- Reviewers should check that source badges are not overstating trust.
- Future paid provider integration should be added behind a provider interface, not by replacing domain source semantics.
- Do not let AI-created foods enter the public database without a future correction/review plan.
