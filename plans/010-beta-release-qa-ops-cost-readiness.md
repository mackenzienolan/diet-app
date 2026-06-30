# Plan 010: Harden Beta Release, QA, Observability, Billing Readiness, And Cost Budget

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 001 through 009 are complete or explicitly marked REJECTED/BLOCKED with accepted rationale. This plan is the release gate and should not be treated as a feature implementation shortcut.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: HIGH
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md` through `plans/009-admin-web-export-delete-privacy-ops.md`
- **Category**: release, qa, observability, cost
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

The MVP handles sensitive diet, weight, image, and account data. A private beta can be lean, but it cannot be sloppy about crashes, data loss, deletion, AI cost runaway, or unsafe goal behavior. This plan turns the implemented app into a controlled beta release with EAS build profiles, Vercel preview/staging/production environments, observability, QA checklists, cost budgets, and a clear path to paid beta.

## Current State

Expected after prior plans:

- Expo mobile app supports onboarding, diary logging, food search, barcode, AI scans, progress, export/delete settings.
- Hono API runs through Vercel Functions.
- Neon Postgres/Drizzle schema exists.
- Vercel Workflows handle AI scans, exports, deletes, imports, and cleanup.
- Next.js web app supports public pricing and minimal admin.
- PostHog, Sentry, and Vercel logs/metrics are selected but may need production hardening.
- RevenueCat is intentionally deferred until paid beta.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test` | all tests pass |
| Vercel check | `bun run vercel:check` | Vercel build/config validates locally where possible |
| Mobile build | documented EAS internal build command | build succeeds |
| Web build | documented web build command | build succeeds |
| API smoke | documented API smoke command | health and auth smoke pass |

## Scope

**In scope**:

- `.github/workflows/**`
- `apps/mobile/eas.json` or EAS config.
- Vercel project/environment config.
- Neon branch/database config.
- PostHog/Sentry/Vercel observability configuration.
- Release checklists and QA scripts.
- Cost budget documentation and alerts.
- Billing readiness design for future RevenueCat plan.
- Store/private beta preparation docs.

**Out of scope**:

- Implementing RevenueCat purchases.
- Public App Store launch.
- Household/professional/wearable features.
- SOC2 compliance program.
- Paid acquisition campaigns.

## Git Workflow

- Branch: `advisor/010-beta-release-qa-ops-cost-readiness`.
- Commit in logical units: CI/release pipeline, observability, QA/runbooks, cost controls, billing readiness docs.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define Vercel And Neon Environments

Support:

- Local dev.
- Preview/per-branch where practical.
- Vercel preview/staging.
- Production.

At minimum, staging and production must have distinct:

- Neon database or branch.
- Vercel Blob stores/prefixes.
- API URLs.
- PostHog project/key or environment tag.
- Sentry environment.
- OpenRouter key/limits.
- Better Auth URL/secrets.

**Verify**: `bun run vercel:check` validates stage-specific config/build locally where possible without requiring production deployment.

### Step 2: Configure GitHub Actions Verification

Ensure CI runs:

- `bun install`
- `bun run typecheck`
- `bun run lint`
- `bun test`
- `bun run vercel:check`
- Web build.

Add caching for Bun/Turbo where safe.

Do not require production secrets for normal PR verification.

**Verify**: run all CI commands locally -> exit 0.

### Step 3: Configure EAS Build And Submit Profiles

In the mobile app, add EAS profiles:

- `development`
- `internal`
- `preview`
- `production`

Private beta target:

- Internal distribution first.
- TestFlight when Apple project/app identifiers are ready.
- Play internal track only if Android beta is in scope.

Document when to use EAS Update versus new native build:

- JS/content-only fixes can use EAS Update if compatible.
- Native module/config changes require a new build.

**Verify**: internal EAS build command succeeds or reaches the documented credential/app-identifier STOP condition.

### Step 4: Configure Sentry

Add Sentry to:

- Mobile.
- Vercel API functions.
- Vercel Workflows.
- Web/admin.

Requirements:

- Environment tags.
- Release/version tags.
- User ID only where privacy policy allows; avoid sending health/food payloads.
- Source maps configured for mobile/web where practical.
- PII scrubbing enabled.

**Verify**: local/test event reaches Sentry in non-production environment or mock transport test passes.

### Step 5: Configure PostHog Product Analytics And Flags

Ensure PostHog captures:

- Activation metrics.
- Trust metrics.
- Retention metrics.
- AI edit/reject metrics.
- Feature flag exposure.

Privacy requirements:

- No raw food names.
- No exact weight.
- No health profile details.
- No images or raw prompts.

Add debug tooling to confirm event payload shape before enabling in beta.

**Verify**: analytics tests prove payload safe-listing; staging smoke event appears in PostHog if credentials are available.

### Step 6: Configure Vercel Operational Monitoring

Add Vercel-native monitoring, logs, and alerts where available for:

- API errors.
- Function duration/cold-start symptoms if available.
- Workflow failures/retries.
- AI scan failures.
- Export/delete job failures.
- Blob cleanup failures.

Keep this minimal; do not add Datadog, AWS CloudWatch, or another paid ops stack in MVP unless Vercel/Sentry are insufficient.

**Verify**: `bun run vercel:check` validates monitoring-related config where local validation is possible, and tests cover workflow failure reporting.

### Step 7: Add Cost Budget And Kill Switches

Document service-by-service beta budget in `plans/README.md` or a release runbook:

- Vercel web/API/functions/workflows/blob.
- Neon Postgres.
- OpenRouter/AI scans.
- PostHog.
- Sentry.
- Email.
- EAS.

Target: keep pre-revenue monthly cost near or under $100 where possible.

Required kill switches:

- Disable AI scan creation.
- Reduce AI scan free limit.
- Disable external barcode fallback if abused.
- Disable costly import jobs.
- Pause exports if workflow cost/storage unexpectedly spikes.

**Verify**: tests or config checks prove AI disabled/limit flags are server-enforced.

### Step 8: Write Manual QA Scripts

Create QA checklist/runbook covering:

- Pricing visible before signup.
- Sign-up/sign-in/sign-out.
- Safe goal setup rejects aggressive target.
- Gentle mode.
- Search food logging.
- Barcode food logging.
- Manual quick add.
- Offline diary save and later sync.
- AI photo scan mock/provider flow.
- AI edit/reject/save.
- Weekly progress dashboard.
- Export request.
- Delete account request.
- Admin access rejection for non-admin.
- Admin job view for admin.

Each script should include expected result.

**Verify**: QA runbook exists and links to commands/build profiles.

### Step 9: Add Beta Acceptance Gates

Define release gates:

- No open P0 bugs.
- No known data-loss bug.
- No known auth/admin authorization bug.
- Export/delete smoke tests pass.
- AI scan kill switch works.
- Crash-free internal build target met during dogfood period.
- At least one full offline logging/sync manual QA pass.
- Safety copy reviewed internally; expert review scheduled before public launch.

**Verify**: release checklist has checkboxes and owners/placeholders.

### Step 10: Prepare Billing Readiness Without Enabling Billing

Document future RevenueCat integration plan:

- Products/entitlements to create.
- Free vs premium limits.
- Where server entitlement checks live.
- How to preserve pricing-before-signup rule.
- How to test sandbox purchases.

Do not implement RevenueCat in this plan unless the product decision changes.

**Verify**: billing readiness doc exists and no active purchase flow is exposed in beta unless explicitly intended.

### Step 11: Add Store/Beta Metadata Draft

Draft private beta metadata:

- App one-liner.
- Trust-first description.
- TestFlight notes.
- Privacy nutrition notes draft.
- Known limitations.
- Support contact.

Avoid claims like:

- "Most accurate AI calorie scanner."
- Guaranteed weight-loss outcomes.
- Medical/dietitian advice.

**Verify**: metadata draft exists and avoids prohibited claims.

## Test Plan

- Full `bun test`.
- CI command parity check.
- EAS internal build.
- Staging API smoke.
- Staging mobile smoke.
- Manual QA checklist.
- Sentry test event.
- PostHog staging event.
- Vercel monitoring/config validation.
- Export/delete smoke tests.

## Done Criteria

- [ ] Staging and production environment config are separate.
- [ ] GitHub Actions runs install, typecheck, lint, tests, Vercel check, and web build.
- [ ] EAS build profiles exist and internal build works or is blocked only by documented credential setup.
- [ ] Sentry configured for mobile, web, API, and workers with PII scrubbing.
- [ ] PostHog analytics/flags configured with privacy-safe payloads.
- [ ] Vercel/Sentry monitoring exists for API/workflow/AI/export/delete failures.
- [ ] Cost budget and kill switches are documented and testable.
- [ ] Manual QA checklist exists and covers core flows.
- [ ] Beta release gates are documented.
- [ ] RevenueCat readiness is documented but not active.
- [ ] Store/private beta metadata draft avoids unsafe claims.
- [ ] `bun run typecheck`, `bun run lint`, `bun test`, and `bun run vercel:check` exit 0.
- [ ] `plans/README.md` status row for Plan 010 is updated.

## STOP Conditions

Stop and report if:

- EAS build requires Apple/Google credentials that are unavailable.
- Production/staging separation cannot be achieved with current Vercel/Neon setup.
- Sentry/PostHog configuration would send sensitive health or food details.
- AI usage cannot be bounded with server-enforced limits.
- A data-loss, authz, export/delete, or unsafe-goal bug is discovered during hardening.
- The team decides to enable paid subscriptions before beta, requiring a new RevenueCat implementation plan.

## Maintenance Notes

- Keep the beta lean, but do not waive privacy, export/delete, or data-loss gates.
- Revisit cost budget weekly during private beta.
- The first paid-beta plan should add RevenueCat and store products without weakening pricing transparency.
