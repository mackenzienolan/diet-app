import type { ConfidenceLabel, FoodSourceType } from "@diet-app/domain";
import { getSourceLabel } from "@diet-app/domain";
import { Badge, type BadgeVariant } from "../components/Badge";

export type SourceBadgeProps = {
  sourceType: FoodSourceType;
};

function sourceVariant(sourceType: FoodSourceType): BadgeVariant {
  switch (sourceType) {
    case "usda":
    case "open_food_facts":
      return "verified";
    case "ai_estimate":
    case "manual_quick_add":
      return "estimated";
    case "user_private":
      return "private";
    default:
      return "default";
  }
}

export function SourceBadge({ sourceType }: SourceBadgeProps) {
  const label = getSourceLabel(sourceType);
  const accessibilityLabel = `Source: ${label.displayLabel}. ${label.helpText}`;

  return (
    <Badge
      label={label.displayLabel}
      variant={sourceVariant(sourceType)}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={label.helpText}
    />
  );
}

export const CONFIDENCE_DISPLAY: Record<
  ConfidenceLabel,
  { label: string; hint: string; variant: BadgeVariant }
> = {
  high: {
    label: "High confidence",
    hint: "Nutrition values are well supported by the source.",
    variant: "verified",
  },
  medium: {
    label: "Medium confidence",
    hint: "Some nutrition values may vary from the source.",
    variant: "default",
  },
  low: {
    label: "Low confidence",
    hint: "Verify these values before relying on them.",
    variant: "warning",
  },
  unknown: {
    label: "Unknown confidence",
    hint: "Confidence could not be determined for this entry.",
    variant: "private",
  },
};

export type ConfidenceBadgeProps = {
  confidence: ConfidenceLabel;
};

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const display = CONFIDENCE_DISPLAY[confidence];
  const accessibilityLabel = `Confidence: ${display.label}. ${display.hint}`;

  return (
    <Badge
      label={display.label}
      variant={display.variant}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={display.hint}
    />
  );
}
