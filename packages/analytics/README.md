# Analytics taxonomy and activation metrics

Privacy-safe product analytics for the diet app. Payloads are **safe-listed** — raw food names, exact weight, health inputs (DOB/sex/height), AI image metadata, and free-text notes are never forwarded.

## Adapters

- `noopAnalyticsAdapter` — default for tests/dev
- `createPostHogAdapter` — wraps a PostHog-like `capture` client and re-applies sanitization

## Trust / activation event constants

| Event | Purpose |
|-------|---------|
| `first_food_logged` | Activation — first successful food log |
| `food_log_saved` | Ongoing logging |
| `ai_scan_started` / `ai_scan_completed` | AI funnel |
| `ai_scan_edited_before_save` | Trust signal — user corrected estimate |
| `ai_scan_rejected` | Trust signal — user discarded estimate |
| `barcode_lookup_succeeded` / `barcode_lookup_not_found` | Barcode funnel |
| `weekly_progress_viewed` | Progress engagement |
| `trust_survey_answered` | In-app 1–5 trust rating |
| `pricing_viewed_before_signup` | Pricing funnel |

## Target dashboard metrics (derive in PostHog; do not invent new event names)

| Metric | Source events / notes |
|--------|------------------------|
| First-session food log rate | `first_food_logged` ÷ sessions with `app_opened` |
| Time to first food log | Latency from `app_opened` / signup → `first_food_logged` |
| D1 / D7 / D30 retention | Unique users returning after first `app_opened` or signup |
| Meals logged per active user per week | Count of `food_log_saved` per active user |
| AI scan edit / reject rates | `ai_scan_edited_before_save` / `ai_scan_rejected` ÷ `ai_scan_completed` |
| Trust rating average | Mean of `trust_survey_answered.rating` |
| Pricing viewed before signup | `pricing_viewed_before_signup` |

## Feature flags

Client flags (`ai_photo_logging_enabled`, `ai_scan_free_limit`, pricing/gentle variants, `beta_cohort_access`) are UX hints only. **Server AI metering always enforces** disable/limit regardless of stale client flags.

## Safe property fields

`sourceType`, `confidenceLabel`, `mealGroup`, `elapsedTimeBucket`, `featureFlagCohort`, booleans such as `gentleMode` / `edited` / `offline`, and integer `rating` (1–5).
