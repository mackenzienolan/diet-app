# Plan 004: Implement Auth, Transparent Onboarding, Safety Goals, And Pricing

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 001, 002, and 003 are complete. Auth routes may be placeholders, but shared domain schemas and mobile UI primitives must exist.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md`, `plans/002-domain-schemas-database-models.md`, `plans/003-mobile-shell-local-db-design-system.md`
- **Category**: auth, onboarding, safety, monetization
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

Transparent pricing and safe goal setup are core trust differentiators, not peripheral onboarding screens. The app must show price and free limits before account creation and before collecting sensitive health details. It must also refuse unsafe targets while giving users an awareness/gentle mode path that does not center weight loss.

## Current State

Expected after prior plans:

- `apps/api` has a Hono skeleton deployed through Vercel Functions.
- `packages/domain` has user, goal, entitlement, and safety schemas.
- `apps/mobile` has public, auth, onboarding, and settings route placeholders.
- `packages/ui` has form, card, badge, and notice primitives.

Selected product rules:

- Pricing visible before signup.
- Users can complete onboarding without starting a trial.
- Private beta may use static pricing and entitlement stubs.
- RevenueCat is deferred until paid beta.
- Strong safety guardrails are required.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test apps/mobile apps/api packages/domain` | all tests pass |
| API dev | documented API dev command | auth health endpoints respond |
| Mobile dev | documented Expo dev command | onboarding flow can be manually completed |

## Scope

**In scope**:

- `apps/api/**` auth/session endpoints.
- `packages/domain/**` onboarding and goal validation refinements.
- `packages/api-client/**` typed auth/onboarding client.
- `apps/mobile/**` welcome, pricing, sign-in, sign-up, onboarding, settings account area.
- `apps/web/**` public pricing page only if Plan 001 created it.

**Out of scope**:

- RevenueCat or real app-store purchase flow.
- Food logging implementation.
- AI scan implementation.
- Professional/household onboarding.
- Medical advice or diagnosis.

## Git Workflow

- Branch: `advisor/004-auth-onboarding-pricing-safety-goals`.
- Commit in logical units: Better Auth backend, API client, pricing/public screens, onboarding/safety, tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Integrate Better Auth On The Backend

Configure Better Auth in `apps/api` with:

- Email/password auth at minimum.
- Session issuance suitable for mobile clients.
- Secure cookie/token settings appropriate for mobile/API use.
- User delete/account lifecycle hooks or placeholders needed by Plan 009.

Use environment variables from `.env.example`; do not commit secrets.

Expose typed Hono routes for:

- Sign up.
- Sign in.
- Sign out.
- Current session/user.
- Request password reset if supported by chosen Better Auth setup.

**Verify**: API auth tests cover sign-up, sign-in, invalid credentials, and current user.

### Step 2: Create Auth-Aware API Client

In `packages/api-client`, wrap Hono RPC calls with:

- Base URL configuration.
- Auth token/session attachment.
- Typed error normalization.
- No logging of tokens or password fields.

In mobile, store auth tokens/session references in secure storage, not SQLite.

**Verify**: client tests confirm auth headers attach and errors normalize without leaking secrets.

### Step 3: Implement Public Welcome And Pricing Screens

In mobile and web where applicable, implement:

- Welcome screen with the trust-first value proposition.
- Pricing/free-limits screen visible without account.
- Clear free tier: manual logging, food search, limited barcode/AI, basic progress, export/delete.
- Premium placeholder: higher scan limits, advanced reports, future household, future integrations.
- Copy that says private beta billing is not active if RevenueCat is not integrated.

Pricing must appear before signup and before health details.

**Verify**: route/screen tests assert pricing text is reachable from welcome without auth.

### Step 4: Implement Sign-In And Sign-Up Screens

Wire mobile auth screens to the API client:

- Email field.
- Password field.
- Submit loading state.
- Inline validation.
- Calm actionable errors.
- Link to pricing and privacy/settings information where applicable.

Do not ask for health details on sign-up. Account creation and goal setup are separate stages.

**Verify**: mobile form tests cover empty fields, invalid email, API error, and successful auth state transition.

### Step 5: Implement Goal Setup Flow

Build onboarding screens for:

- Goal choice: lose weight, maintain, gain muscle, awareness.
- Profile inputs required for estimates.
- Activity level.
- Goal pace.
- Suggested calorie/macro target.
- Safety explanation and warning display.

Use `packages/domain` safety rules. The client may pre-validate, but server must validate again before saving.

**Verify**: API and domain tests reject unsafe targets and accept awareness mode.

### Step 6: Implement Gentle Mode

Add a gentle mode choice:

- Show calories normally.
- Show calories with weekly emphasis.
- Hide calorie totals and emphasize protein, consistency, and meal logging.

Persist the setting in the user's goal/profile. UI behavior can be basic in this plan; Plan 008 expands progress display.

**Verify**: tests confirm gentle mode preference saves and is returned by current profile endpoint.

### Step 7: Save Onboarding State Locally And Remotely

On mobile:

- Persist in-progress onboarding state locally so app restarts do not lose the user's form.
- Save completed goal profile through the API.
- Cache the returned profile locally for offline read.

If the user is offline after auth, allow continuing only for local steps that do not require server save; show clear copy.

**Verify**: local test or integration test confirms onboarding draft survives app restart simulation if the test harness supports it.

### Step 8: Add Settings Account Foundation

In settings, add:

- Account email/profile display.
- Subscription/pricing placeholder.
- Export data placeholder.
- Delete account placeholder.
- Sign out.
- Privacy note about food logs and AI images.

Real export/delete behavior is Plan 009, but entry points should exist now.

**Verify**: settings route renders account/pricing/export/delete/sign-out entries.

### Step 9: Instrument Trust And Onboarding Events

Using `packages/analytics`, define and emit events:

- `pricing_viewed_before_signup`
- `signup_started`
- `signup_completed`
- `goal_setup_started`
- `goal_setup_completed`
- `goal_safety_warning_shown`
- `gentle_mode_selected`

If PostHog is not fully configured, use a no-op analytics adapter with tests proving events are named consistently.

**Verify**: unit tests assert event constants and no-op adapter behavior.

## Test Plan

- API integration tests for Better Auth flows and profile save.
- Domain tests for safe/unsafe goals and awareness mode.
- Mobile form tests for welcome/pricing/auth/onboarding validation.
- API-client tests for session attachment and normalized errors.
- Analytics tests for event naming.

## Done Criteria

- [ ] Pricing/free limits are visible before signup.
- [ ] Better Auth sign-up/sign-in/current-session routes work.
- [ ] Mobile auth screens call typed API client.
- [ ] Goal setup saves safe goals and rejects unsafe ones server-side.
- [ ] Awareness mode and gentle mode are supported.
- [ ] Settings contains account, pricing, export, delete, and sign-out entries.
- [ ] Auth tokens are not stored in SQLite.
- [ ] `bun run typecheck` exits 0.
- [ ] `bun run lint` exits 0.
- [ ] `bun test apps/mobile apps/api packages/domain` exits 0.
- [ ] `plans/README.md` status row for Plan 004 is updated.

## STOP Conditions

Stop and report if:

- Better Auth mobile session behavior requires a materially different auth architecture.
- Safety requirements require registered dietitian review before implementation can proceed.
- Product decides to activate paid subscriptions during private beta, which changes billing scope.
- Server-side goal validation cannot reuse shared domain rules.
- Any health or password data would be logged or stored insecurely.

## Maintenance Notes

- Keep pricing copy synchronized across mobile and web.
- Before public launch, safety copy and calorie floors should receive expert review.
- RevenueCat integration should be added by a future plan without changing the pre-signup transparency rule.
