import { StyleSheet, View, type ViewProps } from "react-native";
import { tokens } from "../tokens";
import { Text } from "./Text";

export type BadgeVariant = "default" | "verified" | "estimated" | "private" | "warning" | "danger";

export type BadgeProps = ViewProps & {
  label: string;
  variant?: BadgeVariant;
  accessibilityHint?: string;
  accessibilityLabel?: string;
};

function getBadgeColors(variant: BadgeVariant) {
  switch (variant) {
    case "verified":
      return { bg: "#DCFCE7", text: tokens.colors.trust.verified, border: tokens.colors.trust.verified };
    case "estimated":
      return { bg: "#FEF3C7", text: tokens.colors.trust.estimated, border: tokens.colors.trust.estimated };
    case "private":
      return { bg: tokens.colors.surface.muted, text: tokens.colors.trust.private, border: tokens.colors.border.strong };
    case "warning":
      return { bg: "#FEF3C7", text: tokens.colors.trust.warning, border: tokens.colors.trust.warning };
    case "danger":
      return { bg: "#FEE2E2", text: tokens.colors.safety.danger, border: tokens.colors.safety.danger };
    default:
      return { bg: tokens.colors.surface.muted, text: tokens.colors.text.secondary, border: tokens.colors.border.default };
  }
}

export function Badge({ label, variant = "default", accessibilityHint, accessibilityLabel, style, ...props }: BadgeProps) {
  const colors = getBadgeColors(variant);

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      style={[styles.base, { backgroundColor: colors.bg, borderColor: colors.border }, style]}
      {...props}
    >
      <Text variant="caption" style={{ color: colors.text, fontSize: tokens.typography.fontSize.xs }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: "flex-start",
    borderRadius: tokens.radius.full,
    borderWidth: 1,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
});
