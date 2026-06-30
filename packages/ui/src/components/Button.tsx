import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type ViewStyle,
} from "react-native";
import { tokens } from "../tokens";

export type ButtonVariant = "default" | "outline" | "ghost";
export type ButtonSize = "default" | "sm" | "lg";

export type ButtonProps = Omit<PressableProps, "children"> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  error?: boolean;
};

function getVariantStyles(variant: ButtonVariant, pressed: boolean, disabled: boolean, error: boolean) {
  if (error) {
    return {
      container: styles.errorContainer,
      text: styles.errorText,
    };
  }

  if (disabled) {
    return {
      container: styles.disabledContainer,
      text: styles.disabledText,
    };
  }

  switch (variant) {
    case "outline":
      return {
        container: [styles.outlineContainer, pressed && styles.outlinePressed],
        text: styles.outlineText,
      };
    case "ghost":
      return {
        container: [styles.ghostContainer, pressed && styles.ghostPressed],
        text: styles.ghostText,
      };
    default:
      return {
        container: [styles.defaultContainer, pressed && styles.defaultPressed],
        text: styles.defaultText,
      };
  }
}

export function Button({
  label,
  variant = "default",
  size = "default",
  loading = false,
  error = false,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === "sm" && styles.sizeSm,
        size === "lg" && styles.sizeLg,
        getVariantStyles(variant, pressed, Boolean(isDisabled), error).container,
        style as ViewStyle,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "default" ? tokens.colors.text.inverse : tokens.colors.brand.primary}
          size="small"
        />
      ) : (
        <Text style={[styles.label, getVariantStyles(variant, false, Boolean(isDisabled), error).text]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.md,
    minHeight: 44,
    paddingHorizontal: tokens.spacing.lg,
  },
  sizeSm: {
    minHeight: 36,
    paddingHorizontal: tokens.spacing.md,
  },
  sizeLg: {
    minHeight: 52,
    paddingHorizontal: tokens.spacing.xl,
  },
  label: {
    fontSize: tokens.typography.fontSize.base,
    fontWeight: tokens.typography.fontWeight.medium,
  },
  defaultContainer: {
    backgroundColor: tokens.colors.brand.primary,
  },
  defaultPressed: {
    backgroundColor: tokens.colors.brand.primaryPressed,
  },
  defaultText: {
    color: tokens.colors.text.inverse,
  },
  outlineContainer: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: tokens.colors.border.default,
  },
  outlinePressed: {
    backgroundColor: tokens.colors.surface.muted,
  },
  outlineText: {
    color: tokens.colors.text.primary,
  },
  ghostContainer: {
    backgroundColor: "transparent",
  },
  ghostPressed: {
    backgroundColor: tokens.colors.surface.muted,
  },
  ghostText: {
    color: tokens.colors.text.primary,
  },
  disabledContainer: {
    backgroundColor: tokens.colors.surface.muted,
  },
  disabledText: {
    color: tokens.colors.brand.primaryDisabled,
  },
  errorContainer: {
    backgroundColor: tokens.colors.safety.danger,
  },
  errorText: {
    color: tokens.colors.text.inverse,
  },
});
