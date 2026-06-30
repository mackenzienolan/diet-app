import { StyleSheet, View, type ViewProps } from "react-native";
import { tokens } from "../tokens";

export type CardVariant = "default" | "elevated" | "muted";

export type CardProps = ViewProps & {
  variant?: CardVariant;
};

export function Card({ variant = "default", style, children, ...props }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        variant === "elevated" && styles.elevated,
        variant === "muted" && styles.muted,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: tokens.colors.surface.card,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.colors.border.default,
    padding: tokens.spacing.lg,
  },
  elevated: {
    backgroundColor: tokens.colors.surface.cardElevated,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  muted: {
    backgroundColor: tokens.colors.surface.muted,
    borderColor: tokens.colors.border.default,
  },
});
