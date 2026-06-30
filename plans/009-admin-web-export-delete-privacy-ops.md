# Plan 009: Implement Admin Web, Export/Delete Flows, And Privacy Operations

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 001, 002, 004, 006, and 007 are complete. Admin operations must inspect real users, logs, scans, and jobs, not only placeholders.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: HIGH
- **Depends on**: `plans/001-foundation-monorepo-vercel-neon.md`, `plans/002-domain-schemas-database-models.md`, `plans/004-auth-onboarding-pricing-safety-goals.md`, `plans/006-diary-logging-local-first-sync.md`, `plans/007-ai-photo-logging-confidence-cost-controls.md`
- **Category**: privacy, admin, operations
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

Trust requires operational follow-through: users need export/delete controls, admins need enough visibility to support beta users, and AI images must not linger beyond the stated retention policy. This plan implements the minimum admin and privacy operations needed for a responsible private beta without building a professional dashboard or full internal back office.

## Current State

Expected after prior plans:

- `apps/web` has public/admin route placeholders.
- Better Auth exists.
- Diary sync stores user logs.
- AI scans store draft/result metadata and short-TTL image references.
- Settings screen has export/delete placeholders.
- Vercel foundation includes Vercel Workflows and Vercel Blob or an equivalent Vercel-native blob storage path.

Selected constraints:

- Minimal protected admin web app.
- Transactional email only.
- Delete AI images by default after a short TTL.
- No public community corrections in MVP.
- No coach/professional dashboard in MVP.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test apps/web apps/mobile apps/api workflows services/email packages/domain` | all tests pass |
| Vercel check | `bun run vercel:check` | export/email/cleanup workflow config validates locally where possible |
| Web dev | documented web dev command | admin app opens locally |

## Scope

**In scope**:

- `apps/web/**` minimal admin app.
- `apps/mobile/**` settings export/delete flows.
- `apps/api/**` export/delete/admin endpoints.
- `workflows/**` export generation, delete account, and cleanup workflows.
- `services/email/**` transactional email adapter.
- Vercel Blob configuration used by export and cleanup code.

**Out of scope**:

- Professional client dashboard.
- Public food correction queue.
- Paid subscription management.
- Full CRM/support tooling.
- Manual database editing UI.

## Git Workflow

- Branch: `advisor/009-admin-web-export-delete-privacy-ops`.
- Commit in logical units: admin auth/routes, export flow, delete flow, email/cleanup workers, tests.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define Admin Authorization

Add an admin role/claim model:

- Admin access must be server-enforced.
- Admin role should not be assignable by normal client requests.
- Admin routes must reject non-admin users.
- Admin actions should be logged without exposing sensitive values.

Use Better Auth extension/hooks if suitable; otherwise use a DB-backed admin allowlist.

**Verify**: API/web tests confirm non-admin users cannot access admin endpoints/pages.

### Step 2: Build Minimal Admin Web Shell

In `apps/web`, implement protected admin routes:

- `/admin`
- `/admin/users`
- `/admin/users/[id]`
- `/admin/foods`
- `/admin/scans`
- `/admin/jobs`

Admin should show:

- User search by email/user ID.
- User account status.
- Recent sync/job failures.
- Food lookup by name/barcode/source.
- AI scan status without showing raw images by default.
- Export/delete request status.

Do not build editing tools unless a plan step explicitly requires them.

**Verify**: web route tests or manual QA confirm admin pages require admin access and render with fixture data.

### Step 3: Implement User Data Export Request

Add mobile settings flow:

- User taps export data.
- App explains export contents.
- User confirms.
- API creates export job.
- Vercel Workflow generates JSON or ZIP containing profile, goals, diary logs, private foods, weight check-ins, scan metadata, and settings.
- User receives download link or email when ready.

Export should not include deleted short-TTL images if they are already removed.

**Verify**: API/workflow tests confirm export contains expected records for a fixture user and excludes another user's data.

### Step 4: Implement Delete Account Request

Add mobile settings flow:

- User taps delete account.
- App explains consequences.
- User confirms with an explicit confirmation step.
- API schedules deletion.
- Vercel Workflow deletes or anonymizes user-owned data according to policy.
- Auth account is disabled/deleted.
- Local store is wiped on next app launch/session event.

MVP policy should be conservative:

- Delete private foods.
- Delete diary entries.
- Delete weight check-ins.
- Delete AI scan metadata where not needed for abuse/security logs.
- Delete Vercel Blob image objects if still present.
- Preserve minimal audit/security logs only if required and documented.

**Verify**: tests confirm deleted user cannot sign in and user-owned records are removed/anonymized.

### Step 5: Add Transactional Email Adapter

In `services/email`, implement transactional email abstraction for:

- Export ready.
- Delete account requested/completed.
- Security-sensitive account changes if available.

Use provider env vars but keep provider swappable. For private beta, a console/no-op adapter is acceptable in local tests.

**Verify**: email adapter tests use mock transport and assert templates do not include sensitive food diary details.

### Step 6: Implement Scan Image Cleanup

Add Vercel Workflow or scheduled cleanup job for:

- Delete processed scan images when delete-on-complete is configured.
- Sweep expired image references.
- Mark cleanup status on scan metadata.
- Emit operational logs for failures without logging object contents.

Vercel Blob may not provide the same lifecycle-rule semantics as S3, so application cleanup must be the primary enforcement path.

**Verify**: workflow tests cover successful delete, missing object, and retryable failure.

### Step 7: Add Admin Job Failure View

Admin jobs page should show:

- Export jobs.
- Delete jobs.
- AI scan jobs.
- Food import jobs.
- Status, created time, retry count, safe error summary.

Do not expose stack traces or sensitive payloads in admin UI by default.

**Verify**: tests ensure job errors are redacted before rendering.

### Step 8: Add Audit Logging For Sensitive Operations

Create audit log table/events for:

- Admin user view.
- Export requested/generated/downloaded.
- Delete requested/completed.
- Admin role changes.
- Scan image cleanup failure.

Do not include secret values, raw diary contents, or raw AI prompts/images.

**Verify**: API tests assert audit events are written for export/delete/admin access.

### Step 9: Wire Mobile Settings Status

Mobile settings should show:

- Export request status.
- Delete account entry and confirmation.
- Privacy note about short-TTL AI images.
- Link to pricing and cancellation instructions placeholder.

**Verify**: mobile tests or manual QA cover export request and delete confirmation screens.

## Test Plan

- Admin authorization tests.
- Export workflow fixture tests.
- Delete-account workflow tests.
- Email adapter tests with mock provider.
- Scan cleanup workflow tests.
- Audit logging tests.
- Mobile settings flow tests.
- Web admin route access tests.

## Done Criteria

- [ ] Minimal admin web app is protected by server-side admin authorization.
- [ ] Admin can view users, foods, scans, jobs, and export/delete statuses.
- [ ] User can request data export from mobile settings.
- [ ] Export job includes only the requesting user's data.
- [ ] User can request account deletion with confirmation.
- [ ] Delete job removes/anonymizes user-owned data per documented policy.
- [ ] Transactional email adapter exists with safe templates.
- [ ] AI scan image cleanup runs and enforces explicit blob expiration/deletion.
- [ ] Sensitive admin/export/delete operations create audit logs.
- [ ] `bun run typecheck`, `bun run lint`, targeted tests, and `bun run vercel:check` exit 0.
- [ ] `plans/README.md` status row for Plan 009 is updated.

## STOP Conditions

Stop and report if:

- The product/legal policy for delete vs anonymize is undecided.
- Admin authorization cannot be made server-side.
- Export files would include another user's data in tests.
- Vercel Blob deletion/expiration cannot enforce the selected privacy policy.
- Transactional email provider selection blocks implementation.

## Maintenance Notes

- Admin is for beta operations only; do not grow it into the coach dashboard.
- Export/delete behavior should be re-reviewed before public launch and before adding household/professional features.
- Reviewers should inspect all admin views for accidental sensitive data exposure.
