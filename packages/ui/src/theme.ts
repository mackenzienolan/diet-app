import type { TextStyle, ViewStyle } from "react-native";
import { tokens } from "./tokens";

export function focusRingStyle(): ViewStyle {
  return {
    borderWidth: 2,
    borderColor: tokens.colors.brand.primary,
  };
}

export const textVariants = {
  title: {
    fontSize: tokens.typography.fontSize.xl,
    fontWeight: tokens.typography.fontWeight.semibold,
    color: tokens.colors.text.primary,
    lineHeight: tokens.typography.fontSize.xl * tokens.typography.lineHeight.tight,
  } satisfies TextStyle,
  body: {
    fontSize: tokens.typography.fontSize.base,
    fontWeight: tokens.typography.fontWeight.normal,
    color: tokens.colors.text.primary,
    lineHeight: tokens.typography.fontSize.base * tokens.typography.lineHeight.normal,
  } satisfies TextStyle,
  caption: {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.normal,
    color: tokens.colors.text.secondary,
    lineHeight: tokens.typography.fontSize.sm * tokens.typography.lineHeight.normal,
  } satisfies TextStyle,
  label: {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.medium,
    color: tokens.colors.text.primary,
  } satisfies TextStyle,
  muted: {
    fontSize: tokens.typography.fontSize.sm,
    fontWeight: tokens.typography.fontWeight.normal,
    color: tokens.colors.text.muted,
  } satisfies TextStyle,
};
