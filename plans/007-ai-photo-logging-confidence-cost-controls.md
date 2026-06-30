# Plan 007: Implement AI Photo Logging With Confidence And Cost Controls

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in the "STOP conditions" section occurs, stop and report instead of improvising. When done, update the status row for this plan in `plans/README.md`.
>
> **Baseline check**: Confirm Plans 002, 003, 005, and 006 are complete. AI scan drafts must save through the normal diary logging flow, not a separate diary path.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: HIGH
- **Depends on**: `plans/002-domain-schemas-database-models.md`, `plans/003-mobile-shell-local-db-design-system.md`, `plans/005-food-data-search-barcode-source-trust.md`, `plans/006-diary-logging-local-first-sync.md`
- **Category**: ai, mobile, cost, safety
- **Planned at**: no git repository available, 2026-06-30

## Why This Matters

Photo logging is a strong activation hook, but it can destroy trust if it presents guesses as facts. The MVP should use AI for speed while making uncertainty visible and editable. This plan wires AI SDK v7 through OpenRouter, validates structured outputs, maps detected foods into the verified food system where possible, and enforces scan limits so pre-revenue costs stay under control.

## Current State

Expected after prior plans:

- `services/ai` has placeholder provider interface.
- `workflows/ai-scan` has a Vercel Workflow placeholder.
- `apps/api` has authenticated endpoints.
- `packages/domain` has `AiScan`, confidence, and food log schemas.
- `apps/mobile` has scan route placeholder, source/confidence UI, local diary logging.
- `apps/api` food search can find candidate foods.

Selected technical constraints:

- Use AI SDK v7.
- Use OpenRouter so cheaper vision models can be tested.
- Strict Zod schema validation is required.
- Hard-meter AI scans.
- Delete meal photos by default after a short TTL.
- No auto-saving AI results.

## Commands You Will Need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install | `bun install` | exit 0 |
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | exit 0 |
| Tests | `bun test services/ai apps/api workflows/ai-scan apps/mobile packages/domain` | all tests pass |
| Vercel check | `bun run vercel:check` | Vercel Workflow and Blob config validate locally where possible |
| Mobile dev | documented Expo dev command | scan draft flow works with mock provider |

## Scope

**In scope**:

- `services/ai/**` provider abstraction and structured output parser.
- `apps/api/**` AI scan create/status endpoints.
- `workflows/ai-scan/**` Vercel Workflow scan processor.
- `packages/domain/**` AI scan schemas/refinements.
- `apps/mobile/**` photo capture, scan status, editable draft UI.
- Vercel Blob configuration used by scan upload/storage code.

**Out of scope**:

- Training custom food vision models.
- Retaining images for model training by default.
- Automatic public food creation from AI results.
- Multi-model consensus unless implemented as a cheap test harness.
- AI coaching/chat.

## Git Workflow

- Branch: `advisor/007-ai-photo-logging-confidence-cost-controls`.
- Commit in logical units: schemas/provider, Vercel API/workflow, mobile UI, tests/cost controls.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Define AI Scan Contracts

In `packages/domain`, refine schemas for:

- `CreateAiScanRequest`
- `AiScanStatus`
- `AiDetectedFoodDraft`
- `AiScanResult`
- `AiScanCostMetadata`

Each detected item must include:

- Display name.
- Estimated serving quantity and unit.
- Calorie/macronutrient estimate.
- Optional range for calories and/or portion.
- Confidence label.
- Reason or uncertainty note.
- Candidate matched food item ID when available.

Reject results that omit confidence.

**Verify**: domain tests reject malformed scan outputs and accept a representative valid scan result.

### Step 2: Add AI Provider Abstraction

In `services/ai`, create provider interface:

- `analyzeMealPhoto(input): Promise<AiScanResult>`
- `estimateCost(input, output): AiScanCostMetadata`
- `providerName`
- `modelName`

Implement OpenRouter-backed provider using AI SDK v7. Also implement a deterministic mock provider for tests and local development.

Do not let app code depend directly on OpenRouter response shapes.

**Verify**: provider tests run against mock provider without network access.

### Step 3: Implement Structured Output And Sanity Validation

Use AI SDK structured output where available, then validate again with Zod.

Add deterministic sanity checks:

- Calories and macros cannot be negative.
- Macro calories cannot be wildly inconsistent with total calories without a warning.
- Confidence must be `high`, `medium`, or `low`.
- Low-confidence estimates should include an uncertainty note.
- Portion values must be plausible positive numbers.

If validation fails, mark scan as failed with user-safe error copy.

**Verify**: tests cover invalid JSON, missing confidence, negative calories, and inconsistent totals.

### Step 4: Add Vercel Blob Short-TTL Image Storage

Using Vercel Blob or the chosen Vercel-native object storage path:

- Store temporary scan images under a scan-specific prefix.
- Keep blobs private or unguessable according to Vercel Blob capabilities.
- Record an explicit `expiresAt` on each scan image reference.
- Ensure API/workflow code deletes blobs after processing by default.
- Add a cleanup workflow for expired blobs because Vercel Blob TTL/lifecycle behavior may not match S3 lifecycle rules.

API should issue a presigned upload URL or accept upload through a controlled endpoint, depending on the repo's chosen pattern.

**Verify**: `bun run vercel:check` -> validates Vercel build/config locally where possible, and tests cover blob expiration metadata.

### Step 5: Implement AI Scan API

Add endpoints:

- `POST /v1/ai-scans`
- `GET /v1/ai-scans/:id`
- `POST /v1/ai-scans/:id/confirm`
- `POST /v1/ai-scans/:id/reject`

Behavior:

- Auth required.
- Check scan limit before accepting.
- Create scan record in `pending` state.
- Store image reference with short-TTL policy.
- Start or enqueue the Vercel Workflow for scan processing.
- Return scan ID/status.
- Confirmation creates normal food log entries through the same domain path as Plan 006.

**Verify**: API tests cover accepted scan, limit exceeded, unauthorized access, status read, confirm, and reject.

### Step 6: Implement Vercel Workflow Processor

Workflow flow:

1. Receive scan event.
2. Load scan metadata and image.
3. Call AI provider.
4. Validate structured output.
5. Match detected food names to existing food search candidates where possible.
6. Save draft result and cost metadata.
7. Delete image immediately after processing if default retention is delete-on-complete, or rely on TTL if deletion fails.

The workflow must be idempotent. Retried workflow steps should not duplicate drafts.

**Verify**: workflow tests with mock provider cover success, provider failure, validation failure, and retry idempotency.

### Step 7: Build Mobile Photo Capture And Draft UI

In mobile:

- Add photo capture/upload screen.
- Show scan pending state.
- Show editable draft result.
- Display confidence and calorie/portion ranges.
- Allow edit quantity/serving per item.
- Allow remove item.
- Allow save confirmed entries to diary.
- Allow reject scan.

Copy rules:

- Always use "estimated" for AI-generated values.
- For low confidence, show a visible warning but not alarmist copy.
- Never save without explicit user tap.

**Verify**: mobile tests or manual QA cover scan pending, result edit, remove, save, and reject.

### Step 8: Implement Metering And Kill Switch

Add entitlement/limit logic:

- Private beta default: very low free AI scan limit.
- Server checks limit before accepting scan.
- PostHog feature flag or server config can disable AI scans.
- API returns clear "limit reached" response.

Add cost metadata:

- Provider.
- Model.
- Input/output token or image unit if available.
- Estimated cost.

**Verify**: tests cover limit reached and feature-disabled behavior.

### Step 9: Add AI Evaluation Fixtures

Create a small local evaluation fixture set without sensitive user images:

- Mock image metadata or synthetic fixture references.
- Expected output shape.
- Expected confidence behavior.

Do not commit real user meal photos.

**Verify**: `bun test services/ai` includes evaluation parser/sanity checks with fixtures.

## Test Plan

- Domain tests for AI schemas and confidence requirements.
- Provider tests with mock provider.
- Validation tests for malformed or unsafe outputs.
- API integration tests for scan lifecycle and limits.
- Worker tests for success/failure/idempotency.
- Mobile flow tests for editable draft behavior.
- Vercel check for workflow/blob configuration.

## Done Criteria

- [ ] AI SDK/OpenRouter provider is abstracted behind `services/ai`.
- [ ] Mock provider works without network for tests/dev.
- [ ] AI outputs are Zod-validated and sanity-checked.
- [ ] Scan images are private and short-TTL/delete-default.
- [ ] API supports create/status/confirm/reject scan lifecycle.
- [ ] Vercel Workflow processes scans idempotently.
- [ ] Mobile scan UI shows editable estimates with confidence/ranges.
- [ ] Low-confidence results are never auto-saved.
- [ ] AI scans are hard-metered and can be disabled.
- [ ] `bun run typecheck`, `bun run lint`, targeted tests, and `bun run vercel:check` exit 0.
- [ ] `plans/README.md` status row for Plan 007 is updated.

## STOP Conditions

Stop and report if:

- AI SDK v7 or OpenRouter cannot provide reliable structured outputs for the selected model path.
- Image upload/storage requires retaining user images longer than the privacy decision allows.
- Vercel Workflows cannot support the scan duration/retry behavior needed for the selected AI provider.
- Cost estimates cannot be measured or bounded enough to enforce the under-$100/month target.
- Confirmation cannot reuse normal diary logging from Plan 006.
- Product direction changes to auto-save AI scans, which conflicts with the trust-first promise.

## Maintenance Notes

- Future provider experiments should add model evaluation before switching defaults.
- Reviewers should test the mock provider path and at least one real provider path in a non-production environment.
- Never use AI scan outputs to create public food database entries without a future review/correction workflow.
