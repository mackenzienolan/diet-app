# Plan 003: Build The Expo App Shell, Local DB, And Design System

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 001 and 002 are complete. `apps/mobile`, `packages/ui`, `packages/domain`, `packages/db`, and `packages/sync` must exist.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md`, `plans/002-domain-schemas-database-models.md`
- **Category**: mobile, local-first, design-system
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

The app's trust promise is experienced through the mobile UI: calm design, fast logging entry points, source badges, offline reliability, and non-shaming states. This plan creates the app shell and local persistence foundation before feature screens are wired. It should leave later executors with reusable primitives instead of one-off screens.

## Current State

Expected after prior plans:

- `apps/mobile` — Expo Router scaffold.
- `packages/ui` — placeholder UI exports.
- `packages/domain` — Zod schemas and source/confidence vocabulary.
- `packages/db` — server Drizzle schema.
- `packages/sync` — sync contracts.

Design constraints from the interview and shadcn skill:

- Visual direction is calm, premium, clean.
- Use semantic tokens over raw colors.
- Preserve hierarchy and explicit interaction states.
- Meet WCAG 2.2 AA where applicable.
- Avoid ambiguous labels and low-contrast text.
- Avoid shame language and red failure states for normal tracking misses.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test apps/mobile packages/ui packages/sync` | all tests pass |
| Mobile dev | documented Expo dev command | app opens with navigation shell |

## Scope

**In scope**:

- `apps/mobile/**`
- `packages/ui/**`
- `packages/sync/**` mobile local-store adapter only.
- Shared design token config in `packages/config/**`.

**Out of scope**:

- Real auth calls.
- Real food search or barcode lookup.
- Real AI calls.
- Real backend sync loop.
- Web/admin implementation beyond shared UI exports.
- Subscription implementation.

## Git Workflow

- Branch: `advisor/003-mobile-shell-local-db-design-system`.
- Commit in logical units: design tokens/components, navigation shell, local DB adapter, accessibility/tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define Design Tokens

In `packages/ui`, define semantic tokens for:

- Surfaces: app background, card, elevated card, muted panel.
- Text: primary, secondary, muted, inverse.
- Brand/action: primary, primary pressed, primary disabled.
- Trust: verified, estimated, private, warning, low confidence.
- Safety: safe, caution, danger.
- Borders, radius, spacing, typography.

Start with a neutral monochrome base and restrained semantic colors:

- Success/trust green only for verified/confident states.
- Warning amber for uncertainty or calorie floor warnings.
- Danger red only for true errors or safety-critical warnings.

**Verify**: `bun test packages/ui` -> token tests confirm every semantic token exists.

### Step 2: Build shadcn-Inspired Primitives

Create React Native-compatible primitives:

- `Button`
- `Card`
- `Text`
- `Input`
- `Badge`
- `Sheet`
- `EmptyState`
- `Divider`
- `ListRow`
- `ProgressRing` or simple progress bar

Required states:

- default
- pressed
- disabled
- loading
- error where applicable
- focus-visible where supported

Do not import web `shadcn/ui` components directly into React Native. Match the shadcn style principles: minimal, composable, accessible, token-driven.

**Verify**: component tests or smoke tests render each primitive without throwing.

### Step 3: Build Trust And Nutrition UI Components

Add domain-specific components:

- `SourceBadge`
- `ConfidenceBadge`
- `NutritionSummary`
- `MacroRow`
- `CalorieRange`
- `GentleModeNotice`
- `OfflineStatusBadge`
- `SyncStatusBanner`

Use source labels from `packages/domain` so labels do not drift.

Accessibility rules:

- Confidence must not be communicated by color alone.
- Source badges need screen-reader labels such as "Source: USDA public database".
- Estimated AI values should include the word "estimated" in accessible text.

**Verify**: tests assert rendered text includes source/confidence labels.

### Step 4: Create Mobile Route Shell

In `apps/mobile`, implement Expo Router groups:

```text
app/
├── (public)/
│   ├── welcome.tsx
│   └── pricing.tsx
├── (auth)/
│   ├── sign-in.tsx
│   └── sign-up.tsx
├── (onboarding)/
│   ├── goal.tsx
│   ├── safety.tsx
│   └── gentle-mode.tsx
└── (app)/
    ├── diary.tsx
    ├── add-food.tsx
    ├── scan.tsx
    ├── progress.tsx
    └── settings.tsx
```

Add placeholder screens only. Each screen should use real `packages/ui` components and calm copy.

**Verify**: mobile dev command opens the app; navigating to each route does not throw.

### Step 5: Define Mobile State Ownership Rules

Document and implement initial state layers:

- Local SQLite/Drizzle owns durable diary, foods cached for the user, pending sync, and weight check-ins.
- TanStack Query owns server reads and mutation lifecycle.
- Zustand owns ephemeral UI state like active meal group, open sheets, and onboarding progress before persistence.
- React Hook Form or chosen form helper owns form-local state.

Create a short `apps/mobile/docs/state-ownership.md` or equivalent in-app docs if the repo has a docs convention. If docs outside plans are not desired yet, put this in a code comment near the store setup.

**Verify**: `bun run typecheck` -> exit 0.

### Step 6: Implement Expo SQLite Local Store Adapter

In `packages/sync` or `apps/mobile/src/local`, create the mobile local store adapter using Expo SQLite and local Drizzle schema for:

- `local_food_log_entries`
- `local_food_items`
- `local_weight_check_ins`
- `pending_mutations`
- `sync_state`
- `deleted_records`

Keep the local schema aligned with shared domain schemas, not necessarily identical to server tables.

Required methods:

- `initializeLocalStore(userId, deviceId)`
- `insertOrUpdateFoodLogEntry(entry)`
- `listFoodLogEntriesForDate(date)`
- `enqueuePendingMutation(mutation)`
- `listPendingMutations()`
- `markMutationSynced(mutationId)`
- `markMutationFailed(mutationId, error)`
- `setSyncCursor(entity, cursor)`
- `wipeLocalStore()`

**Verify**: local adapter tests initialize, insert diary entry, list by date, enqueue mutation, and wipe.

### Step 7: Add Local Data Privacy Baseline

Use platform-secure storage for auth/session tokens later, not SQLite. For MVP local diary privacy:

- Keep sensitive tokens out of SQLite.
- Do not persist raw AI image data in SQLite.
- Add a documented placeholder for SQLCipher or field-level encryption if selected later.
- Ensure logs do not print full food diaries, health inputs, or tokens.

**Verify**: search test or lint rule if available confirms no `console.log` in mobile source except explicitly allowed dev-only logger.

### Step 8: Add Empty And Offline States

Implement reusable empty states:

- No foods logged today.
- No recent foods yet.
- Offline changes saved locally.
- Sync failed but diary is still available.
- AI scans unavailable due to limit or network.

Copy should be neutral and actionable. Avoid shame language.

**Verify**: component tests render each empty state with expected text.

## Test Plan

- `packages/ui` component smoke tests for primitives and trust components.
- `apps/mobile` route smoke tests if configured.
- Local-store adapter tests for initialization, insert/list, pending mutation, sync state, and wipe.
- Accessibility checks for source/confidence text where the test framework supports it.

## Done Criteria

- [ ] Mobile app route shell exists with public, auth, onboarding, and app groups.
- [ ] Shared UI tokens and primitives exist in `packages/ui`.
- [ ] Source/confidence/trust UI components exist and use domain labels.
- [ ] Local SQLite adapter exists and passes adapter tests.
- [ ] Durable data and ephemeral UI state ownership are documented.
- [ ] Empty/offline states exist with neutral copy.
- [ ] `bun run typecheck` exits 0.
- [ ] `bun run lint` exits 0.
- [ ] `bun test apps/mobile packages/ui packages/sync` exits 0.
- [ ] Mobile dev command opens navigation shell.
- [ ] `plans/README.md` status row for Plan 003 is updated.

## STOP Conditions

Stop and report if:

- Expo SQLite/Drizzle cannot be used in the selected Expo managed/dev-client setup.
- The design system requires a dependency that does not work in React Native.
- Local encryption requirements are clarified as mandatory before any beta and cannot be satisfied with the chosen Expo setup.
- Plan 002 domain schemas are missing or unstable.
- Implementing route shell requires real auth/session behavior from Plan 004.

## Maintenance Notes

- Do not let feature screens bypass shared trust components for source/confidence display.
- Reviewers should check that components are accessible and token-driven, not hardcoded one-offs.
- Later web/admin UI can reuse token vocabulary but should not force mobile components to carry web-only concerns.
