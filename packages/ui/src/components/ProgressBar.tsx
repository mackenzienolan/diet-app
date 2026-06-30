import { StyleSheet, View, type ViewProps } from "react-native";
import { tokens } from "../tokens";
import { Text } from "./Text";

export type ProgressBarProps = ViewProps & {
  progress: number;
  label?: string;
  showPercentage?: boolean;
};

export function ProgressBar({
  progress,
  label,
  showPercentage = false,
  style,
  accessibilityLabel,
  ...props
}: ProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const percentage = Math.round(clamped * 100);

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? label ?? `Progress ${percentage} percent`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percentage }}
      style={[styles.container, style]}
      {...props}
    >
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="label">{label}</Text>
          {showPercentage ? <Text variant="muted">{percentage}%</Text> : null}
        </View>
      ) : null}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percentage}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: tokens.spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  track: {
    height: 8,
    borderRadius: tokens.radius.full,
    backgroundColor: tokens.colors.surface.muted,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: tokens.colors.brand.primary,
    borderRadius: tokens.radius.full,
  },
});
