# Plan 008: Implement Weekly Progress, Trust Analytics, And Feature Flags

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 004, 006, and 007 are complete. Goal profile, diary totals, logging events, and AI scan lifecycle should exist.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED
- **Depends on**: `plans/004-auth-onboarding-pricing-safety-goals.md`, `plans/006-diary-logging-local-first-sync.md`, `plans/007-ai-photo-logging-confidence-cost-controls.md`
- **Category**: analytics, mobile, product-quality
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

The MVP success criterion is retention and trust, not weight-loss claims. The progress dashboard should help users understand weekly consistency without shame, and analytics should reveal whether users trust the numbers, edit AI estimates, and return to log again. Feature flags let the team meter AI and test onboarding/pricing safely without app-store releases.

## Current State

Expected after prior plans:

- Users can complete onboarding and choose gentle mode.
- Diary logging works locally and syncs.
- AI scans produce editable drafts.
- `packages/analytics` has event constants/adapters.
- PostHog is selected for product analytics and flags.
- Sentry and Vercel logs/metrics exist for errors/ops in later hardening.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test apps/mobile packages/analytics packages/domain apps/api` | all tests pass |
| Mobile dev | documented Expo dev command | progress screen renders real diary data |

## Scope

**In scope**:

- `apps/mobile/**` progress, weight check-in, trust survey microcopy.
- `packages/analytics/**` PostHog adapter, event taxonomy, privacy filters.
- `apps/api/**` optional flag/bootstrap endpoint if direct PostHog client is not used on mobile.
- `packages/domain/**` progress summary pure functions.

**Out of scope**:

- Wearable integrations.
- Exercise calorie adjustment.
- Medical outcome claims.
- Professional reports.
- RevenueCat experiments.

## Git Workflow

- Branch: `advisor/008-progress-trust-analytics-feature-flags`.
- Commit in logical units: progress summaries, analytics adapter, feature flags, mobile UI/tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define Progress Summary Pure Functions

In `packages/domain`, add functions for:

- Weekly calorie average.
- Protein consistency.
- Macro average.
- Logged days count.
- Goal comparison using neutral language.
- Gentle mode progress summary.

Rules:

- Missing days should not be treated as failure by default.
- Do not show "blew your goal" or equivalent shame copy.
- Do not infer medical outcomes.

**Verify**: tests cover full week, partial week, no logs, gentle mode, and calorie-hidden mode.

### Step 2: Implement Weight Check-Ins

Add mobile flow for:

- Add weight check-in.
- Edit/delete own check-in.
- Display weight trend lightly if at least two points exist.

Use user-selected units where available. Weight is sensitive; do not send raw values in analytics.

**Verify**: local repository/API tests cover create/edit/delete/list check-ins.

### Step 3: Build Progress Dashboard

In mobile, implement:

- Weekly calorie average card.
- Protein consistency card.
- Macro breakdown card.
- Logged days card.
- Weight trend card.
- Gentle mode variants.

Copy should be neutral:

- "Your weekly average"
- "Protein consistency"
- "Logged 4 days this week"
- "No data yet. Log a meal to start seeing weekly patterns."

**Verify**: screen tests or manual QA cover normal mode, gentle mode, and empty state.

### Step 4: Implement Privacy-Safe Analytics Adapter

In `packages/analytics`, implement:

- Event name constants.
- Typed event payload schemas.
- PostHog adapter.
- No-op adapter for tests/dev.
- Payload redaction/safe-listing.

Do not send:

- Raw food names.
- Exact weight.
- Health inputs such as date of birth/sex/height.
- Raw AI image metadata.
- User-entered notes.

Safe fields:

- Source type.
- Confidence label.
- Meal group.
- Elapsed time bucket.
- Feature flag cohort.
- Boolean states such as gentle mode enabled.

**Verify**: tests assert unsafe fields are stripped or rejected.

### Step 5: Instrument Trust Metrics

Emit events:

- `first_food_logged`
- `food_log_saved`
- `ai_scan_started`
- `ai_scan_completed`
- `ai_scan_edited_before_save`
- `ai_scan_rejected`
- `barcode_lookup_succeeded`
- `barcode_lookup_not_found`
- `weekly_progress_viewed`
- `trust_survey_answered`

Add an optional in-app micro-survey after enough usage:

- "How much do you trust the numbers in this app?"
- 1-5 scale.
- Optional feedback text only if privacy policy and storage plan allow it.

**Verify**: tests confirm events are emitted through adapter and payloads are privacy-safe.

### Step 6: Add PostHog Feature Flags

Add flag checks for:

- AI photo logging enabled.
- AI scan free limit.
- Onboarding pricing copy variant.
- Gentle mode prompt variant.
- Beta cohort access.

Decide whether flags are evaluated:

- Directly in mobile via PostHog SDK.
- Through backend bootstrap endpoint that returns safe flag values.

For sensitive entitlement or cost controls, server must enforce regardless of client flags.

**Verify**: tests cover server-side AI disabled/limit behavior even if client flag is stale.

### Step 7: Add Activation And Retention Dashboard Notes

Create a lightweight analytics README in `packages/analytics` or comments defining target metrics:

- First-session food log rate.
- Time to first food log.
- D1/D7/D30 retention.
- Meals logged per active user per week.
- AI scan edit/reject rates.
- Trust rating average.
- Pricing viewed before signup.

Do not create PostHog dashboards unless MCP/API tooling is explicitly requested later.

**Verify**: docs/tests confirm every named metric has corresponding event constants.

## Test Plan

- Domain tests for weekly summary calculations and gentle mode.
- Mobile tests for progress screen states.
- Analytics tests for event schema and privacy filtering.
- Feature flag tests for fallback defaults and server-side enforcement.
- API tests for weight check-ins if backend sync/storage is used.

## Done Criteria

- [ ] Weekly progress summary functions exist and are tested.
- [ ] Progress dashboard renders real diary data.
- [ ] Gentle mode changes progress presentation.
- [ ] Weight check-ins can be created, edited, deleted, and viewed.
- [ ] Analytics adapter safe-lists payloads.
- [ ] Trust and activation events are instrumented.
- [ ] PostHog feature flags control AI/onboarding/beta surfaces.
- [ ] Server still enforces AI cost controls.
- [ ] `bun run typecheck`, `bun run lint`, and targeted tests exit 0.
- [ ] `plans/README.md` status row for Plan 008 is updated.

## STOP Conditions

Stop and report if:

- Product wants to track exact food names, exact weight, or health fields in analytics without a privacy decision.
- Progress copy starts implying medical or guaranteed weight-loss outcomes.
- Feature flag evaluation is required for billing/security decisions without server enforcement.
- Wearable/exercise calorie adjustment is pulled into MVP scope.

## Maintenance Notes

- Analytics schemas should be reviewed whenever new events are added.
- Trust metrics are product health signals; do not optimize only for AI scan volume.
- Future dashboards should use the event taxonomy from this plan rather than inventing new names.
