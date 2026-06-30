export const UI_VERSION = "0.1.0";

export { tokens, assertAllTokensExist, REQUIRED_TOKEN_PATHS } from "./tokens";
export type { Tokens } from "./tokens";
export { textVariants, focusRingStyle } from "./theme";

export { Button } from "./components/Button";
export type { ButtonProps, ButtonVariant, ButtonSize } from "./components/Button";

export { Card } from "./components/Card";
export type { CardProps, CardVariant } from "./components/Card";

export { Text } from "./components/Text";
export type { TextProps, TextVariant } from "./components/Text";

export { Input } from "./components/Input";
export type { InputProps } from "./components/Input";

export { Badge } from "./components/Badge";
export type { BadgeProps, BadgeVariant } from "./components/Badge";

export { Sheet } from "./components/Sheet";
export type { SheetProps } from "./components/Sheet";

export { EmptyState } from "./components/EmptyState";
export type { EmptyStateProps } from "./components/EmptyState";

export { Divider } from "./components/Divider";
export type { DividerProps } from "./components/Divider";

export { ListRow } from "./components/ListRow";
export type { ListRowProps } from "./components/ListRow";

export { ProgressBar } from "./components/ProgressBar";
export type { ProgressBarProps } from "./components/ProgressBar";

export { SourceBadge, ConfidenceBadge, CONFIDENCE_DISPLAY } from "./trust/SourceBadge";
export type { SourceBadgeProps, ConfidenceBadgeProps } from "./trust/SourceBadge";

export { NutritionSummary } from "./trust/NutritionSummary";
export type { NutritionSummaryProps } from "./trust/NutritionSummary";

export { MacroRow } from "./trust/MacroRow";
export type { MacroRowProps } from "./trust/MacroRow";

export { CalorieRange } from "./trust/CalorieRange";
export type { CalorieRangeProps } from "./trust/CalorieRange";

export { GentleModeNotice } from "./trust/GentleModeNotice";
export type { GentleModeNoticeProps } from "./trust/GentleModeNotice";

export { OfflineStatusBadge } from "./trust/OfflineStatusBadge";
export type { OfflineStatusBadgeProps } from "./trust/OfflineStatusBadge";

export { SyncStatusBanner } from "./trust/SyncStatusBanner";
export type { SyncStatusBannerProps, SyncStatus } from "./trust/SyncStatusBanner";

export {
  NoFoodsLoggedTodayEmptyState,
  NoRecentFoodsEmptyState,
  OfflineChangesSavedEmptyState,
  SyncFailedDiaryAvailableEmptyState,
  AiScansUnavailableEmptyState,
} from "./empty-states";
