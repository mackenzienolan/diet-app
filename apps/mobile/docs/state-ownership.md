# Mobile state ownership

This document describes how durable and ephemeral state is owned in the mobile app.

## Local SQLite (via `@diet-app/sync/local`)

Owns durable on-device data:

- Food diary entries (`local_food_log_entries`)
- Cached food items for the user (`local_food_items`)
- Weight check-ins (`local_weight_check_ins`)
- Pending sync mutations (`pending_mutations`)
- Sync cursors (`sync_state`)
- Tombstones (`deleted_records`)

Auth/session tokens must **not** be stored in SQLite. Use platform secure storage when auth lands.

Raw AI image bytes must **not** be persisted in SQLite.

## TanStack Query (future)

Will own server reads and mutation lifecycle once the sync loop is wired:

- Remote profile and entitlement fetches
- Pull/push orchestration status
- Optimistic updates reconciled against local store

## Zustand (future)

Will own ephemeral UI state:

- Active meal group in the diary
- Open sheets and modals
- Onboarding step progress before persistence

## React Hook Form (future)

Will own form-local state for sign-in, onboarding, and food entry forms.

## Privacy baseline

See `apps/mobile/lib/logger.ts` — production code must not log full diaries, health inputs, or tokens. SQLCipher or field-level encryption may be added before beta; see `LOCAL_STORE_ENCRYPTION_NOTE` in `@diet-app/sync`.
