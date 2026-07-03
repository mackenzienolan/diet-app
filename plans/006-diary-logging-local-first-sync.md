# Plan 006: Implement Diary Logging, Local-First Sync, And Offline Reliability

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 002, 003, 004, and 005 are complete. Mobile local DB, auth, goal profile, and food search/barcode endpoints must exist.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: HIGH
- **Depends on**: `plans/002-domain-schemas-database-models.md`, `plans/003-mobile-shell-local-db-design-system.md`, `plans/004-auth-onboarding-pricing-safety-goals.md`, `plans/005-food-data-search-barcode-source-trust.md`
- **Category**: mobile, sync, core-feature
- **Planned at**: 2fd8c82, 2026-06-30
- **Executed at**: worktree `plan006-9e399398`, branch `advisor/006-diary-logging-local-first-sync`

## Why This Matters

Food logging is the app. If diary writes are slow, blocked by network, or lose data during sync, users will not trust the product. This plan implements the core logging loop with local-first writes, nutrition snapshots, pending mutation sync, and offline states.

## Current State

Expected after prior plans:

- Mobile has app shell, local SQLite adapter, and trust components.
- Auth and goal profile exist.
- Food search, barcode lookup, and private food creation exist.
- Domain schemas define food log entries, nutrition snapshots, sync contracts, and tombstones.

MVP logging sources:

- Manual quick add.
- Food search result.
- Barcode result.
- User-private food.
- AI estimate later in Plan 007.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test apps/mobile apps/api packages/sync packages/domain` | all tests pass |
| Mobile dev | documented Expo dev command | diary flow works manually |
| API dev | documented API dev command | sync endpoints respond |

## Scope

**In scope**:

- `apps/mobile/**` diary/add-food/recent/copy/edit/delete flows.
- `packages/sync/**` push/pull client and merge helpers.
- `apps/api/**` log-entry sync endpoints.
- `packages/api-client/**` diary/sync client methods.
- Domain tests for nutrition snapshots and sync payloads.

**Out of scope**:

- AI photo logging.
- Weekly progress analytics beyond displaying daily totals.
- Household meal planning and leftovers.
- Wearable/exercise calories.
- Real-time websocket sync.

## Git Workflow

- Branch: `advisor/006-diary-logging-local-first-sync`.
- Commit in logical units: local diary operations, API sync endpoints, mobile flows, tests/offline states.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Implement Local Diary Repository

Extend the mobile local store with repository methods:

- `createFoodLogEntry`
- `updateFoodLogEntry`
- `deleteFoodLogEntry`
- `listDiaryDay`
- `listRecentFoods`
- `copyMealFromDate`
- `calculateDiaryTotals`

Every entry must include a nutrition snapshot at save time:

- calories
- protein
- carbs
- fat
- serving quantity/unit
- source type
- confidence label

**Verify**: local repository tests cover create, update, delete tombstone, list by day, recent foods, and totals.

### Step 2: Build Diary Day Screen

In `apps/mobile`, implement the Today Diary screen:

- Date selector for today/yesterday/tomorrow.
- Meal groups: breakfast, lunch, dinner, snack.
- Empty states for each meal group.
- Daily total summary.
- Add-food buttons for search, barcode, manual quick add.
- Offline/sync status banner.

Gentle mode must affect display if available:

- Normal mode shows calorie totals.
- Gentle mode can de-emphasize calories and show consistency/protein first.

**Verify**: mobile screen tests or manual QA confirm diary renders empty, with entries, and in gentle mode.

### Step 3: Implement Add From Search And Barcode

Wire selected search/barcode food into an add-entry flow:

- Select food.
- Choose serving unit.
- Set quantity.
- Preview nutrition.
- Save locally.
- Queue pending mutation.

The save action must not require network after food details are loaded.

**Verify**: local/offline test confirms entry saves when API is unavailable after selection.

### Step 4: Implement Manual Quick Add

Add manual quick-add flow:

- Calories required.
- Protein/carbs/fat optional but encouraged.
- Meal group.
- Optional label.
- Source type `manual_quick_add`.
- Confidence `unknown` or `user_entered` if domain uses that label.

Manual quick-add should be fast and not force full food creation.

**Verify**: tests cover calorie-only quick add and macro quick add.

### Step 5: Implement Edit, Delete, And Copy

Add:

- Edit serving quantity/unit.
- Move meal group.
- Delete entry using tombstone semantics.
- Copy a meal from previous day.
- Recently logged foods.

Deletes should queue sync mutations and not hard-delete local rows until sync/state rules allow it.

**Verify**: tests cover edit preserving original source metadata, delete tombstone, copy creates new entry with new ID/date.

### Step 6: Implement Server Diary Sync Endpoints

Add API routes:

- `POST /v1/sync/push`
- `GET /v1/sync/pull?since=`

MVP behavior:

- Auth required.
- Validate payload with shared Zod schemas.
- Upsert user-owned food log entries and tombstones.
- Reject entries for another user.
- Return accepted mutation IDs and server timestamps/cursor.

Do not sync public food database through this endpoint. Food search/cache sync can be separate later.

**Verify**: API integration tests cover push create, push update, push delete, pull after cursor, and ownership rejection.

### Step 7: Implement Mobile Sync Loop

Add a sync service that:

- Runs on app foreground.
- Runs after successful local mutation when online.
- Backs off on failure.
- Pushes pending mutations before pulling remote changes.
- Updates sync state and pending mutation statuses.
- Shows errors through non-blocking sync banner.

Do not block local logging on sync failures.

**Verify**: sync tests simulate failed push, retry, accepted mutation, and pull merge.

### Step 8: Add Conflict Rules

Implement simple MVP conflict behavior:

- Same entry edited on two devices: latest `updatedAt` wins unless server rejects stale update with structured conflict.
- Deleted entry wins over stale edit if delete timestamp is newer.
- Goal safety conflicts remain server-authoritative.

Document this in `packages/sync` comments or README.

**Verify**: conflict tests cover update/update and delete/update cases.

### Step 9: Instrument Logging Metrics

Emit analytics events:

- `food_log_started`
- `food_log_saved`
- `food_log_deleted`
- `manual_quick_add_saved`
- `barcode_food_logged`
- `search_food_logged`
- `offline_log_saved`
- `sync_failed`
- `sync_recovered`

Include safe metadata only: source type, meal group, confidence label, elapsed logging time. Do not send food diary details or health values unless explicitly approved.

**Verify**: tests assert analytics helper strips or omits sensitive fields.

## Test Plan

- Local repository unit tests for CRUD, totals, tombstones, recent foods, copy meal.
- API integration tests for sync push/pull and authorization.
- Sync service tests for retry/backoff and conflict handling.
- Mobile component/flow tests for diary empty state, add entry, edit/delete, gentle mode.
- Analytics tests for event names and safe metadata.

## Done Criteria

- [ ] Diary day screen supports meal groups and daily totals.
- [ ] Users can log from search, barcode, and manual quick add.
- [ ] Local-first save works while offline.
- [ ] Food log entries store nutrition snapshots.
- [ ] Edit/delete/copy/recent foods work locally.
- [ ] Sync push/pull endpoints validate ownership and schemas.
- [ ] Mobile sync loop pushes pending changes and pulls updates.
- [ ] Sync failure does not block logging.
- [ ] Logging analytics are emitted without sensitive details.
- [ ] `bun run typecheck`, `bun run lint`, and targeted tests exit 0.
- [ ] `plans/README.md` status row for Plan 006 is updated.

## STOP Conditions

Stop and report if:

- Local-first writes conflict with a new requirement that server must be authoritative for every diary save.
- The selected local DB adapter cannot support tombstones or required queries.
- Sync ownership checks cannot be implemented with current auth/session data.
- Conflict rules become multi-user collaborative, which is beyond MVP.
- Analytics requirements would send sensitive diary details without explicit approval.

## Maintenance Notes

- Future AI logging must create the same normal food log entries, not a parallel diary system.
- Future progress dashboards should use diary repository totals rather than recalculating from UI state.
- Reviewers should test airplane mode manually before approving this plan.
