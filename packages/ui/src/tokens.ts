import { designTokens } from "@diet-app/config/design-tokens";

export { designTokens };

/** React Native token map — mirrors shared semantic tokens. */
export const tokens = {
  colors: {
    surface: {
      app: designTokens.colors.surface.app,
      card: designTokens.colors.surface.card,
      cardElevated: designTokens.colors.surface.cardElevated,
      muted: designTokens.colors.surface.muted,
    },
    text: {
      primary: designTokens.colors.text.primary,
      secondary: designTokens.colors.text.secondary,
      muted: designTokens.colors.text.muted,
      inverse: designTokens.colors.text.inverse,
    },
    brand: {
      primary: designTokens.colors.brand.primary,
      primaryPressed: designTokens.colors.brand.primaryPressed,
      primaryDisabled: designTokens.colors.brand.primaryDisabled,
    },
    trust: {
      verified: designTokens.colors.trust.verified,
      estimated: designTokens.colors.trust.estimated,
      private: designTokens.colors.trust.private,
      warning: designTokens.colors.trust.warning,
      lowConfidence: designTokens.colors.trust.lowConfidence,
    },
    safety: {
      safe: designTokens.colors.safety.safe,
      caution: designTokens.colors.safety.caution,
      danger: designTokens.colors.safety.danger,
    },
    border: {
      default: designTokens.colors.border.default,
      strong: designTokens.colors.border.strong,
    },
  },
  radius: designTokens.radius,
  spacing: designTokens.spacing,
  typography: designTokens.typography,
} as const;

export type Tokens = typeof tokens;

/** Every semantic token path required by the design system. */
export const REQUIRED_TOKEN_PATHS = [
  "colors.surface.app",
  "colors.surface.card",
  "colors.surface.cardElevated",
  "colors.surface.muted",
  "colors.text.primary",
  "colors.text.secondary",
  "colors.text.muted",
  "colors.text.inverse",
  "colors.brand.primary",
  "colors.brand.primaryPressed",
  "colors.brand.primaryDisabled",
  "colors.trust.verified",
  "colors.trust.estimated",
  "colors.trust.private",
  "colors.trust.warning",
  "colors.trust.lowConfidence",
  "colors.safety.safe",
  "colors.safety.caution",
  "colors.safety.danger",
  "colors.border.default",
  "colors.border.strong",
  "radius.sm",
  "radius.md",
  "radius.lg",
  "radius.xl",
  "radius.full",
  "spacing.xs",
  "spacing.sm",
  "spacing.md",
  "spacing.lg",
  "spacing.xl",
  "spacing.2xl",
  "typography.fontSize.xs",
  "typography.fontSize.sm",
  "typography.fontSize.base",
  "typography.fontSize.lg",
  "typography.fontSize.xl",
  "typography.fontSize.2xl",
] as const;

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export function assertAllTokensExist(): void {
  for (const path of REQUIRED_TOKEN_PATHS) {
    const value = getNestedValue(tokens as unknown as Record<string, unknown>, path);
    if (value === undefined || value === null || value === "") {
      throw new Error(`Missing semantic token: ${path}`);
    }
  }
}
