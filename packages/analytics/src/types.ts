export const AnalyticsEvents = {
  APP_OPENED: "app_opened",
  DIARY_ENTRY_CREATED: "diary_entry_created",
  FOOD_SEARCHED: "food_searched",
  FOOD_LOG_STARTED: "food_log_started",
  FIRST_FOOD_LOGGED: "first_food_logged",
  FOOD_LOG_SAVED: "food_log_saved",
  FOOD_LOG_DELETED: "food_log_deleted",
  MANUAL_QUICK_ADD_SAVED: "manual_quick_add_saved",
  BARCODE_FOOD_LOGGED: "barcode_food_logged",
  BARCODE_LOOKUP_SUCCEEDED: "barcode_lookup_succeeded",
  BARCODE_LOOKUP_NOT_FOUND: "barcode_lookup_not_found",
  SEARCH_FOOD_LOGGED: "search_food_logged",
  OFFLINE_LOG_SAVED: "offline_log_saved",
  SYNC_FAILED: "sync_failed",
  SYNC_RECOVERED: "sync_recovered",
  AI_SCAN_STARTED: "ai_scan_started",
  AI_SCAN_COMPLETED: "ai_scan_completed",
  AI_SCAN_EDITED_BEFORE_SAVE: "ai_scan_edited_before_save",
  AI_SCAN_REJECTED: "ai_scan_rejected",
  WEEKLY_PROGRESS_VIEWED: "weekly_progress_viewed",
  TRUST_SURVEY_ANSWERED: "trust_survey_answered",
  ONBOARDING_COMPLETED: "onboarding_completed",
  SUBSCRIPTION_VIEWED: "subscription_viewed",
  PRICING_VIEWED_BEFORE_SIGNUP: "pricing_viewed_before_signup",
  SIGNUP_STARTED: "signup_started",
  SIGNUP_COMPLETED: "signup_completed",
  GOAL_SETUP_STARTED: "goal_setup_started",
  GOAL_SETUP_COMPLETED: "goal_setup_completed",
  GOAL_SAFETY_WARNING_SHOWN: "goal_safety_warning_shown",
  GENTLE_MODE_SELECTED: "gentle_mode_selected",
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvents)[keyof typeof AnalyticsEvents];

export type AnalyticsAdapter = {
  track: (name: AnalyticsEventName, properties?: Record<string, unknown>) => void;
  identify?: (distinctId: string, properties?: Record<string, unknown>) => void;
};
