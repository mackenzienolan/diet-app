/**
 * Shared semantic design tokens for web (Tailwind) and mobile (React Native).
 * Prefer these tokens over raw color values in UI code.
 */
export const designTokens = {
  colors: {
    surface: {
      app: "#FAFAFA",
      card: "#FFFFFF",
      cardElevated: "#FFFFFF",
      muted: "#F4F4F5",
    },
    text: {
      primary: "#18181B",
      secondary: "#52525B",
      muted: "#71717A",
      inverse: "#FAFAFA",
    },
    brand: {
      primary: "#18181B",
      primaryPressed: "#27272A",
      primaryDisabled: "#A1A1AA",
    },
    trust: {
      verified: "#16A34A",
      estimated: "#D97706",
      private: "#52525B",
      warning: "#D97706",
      lowConfidence: "#71717A",
    },
    safety: {
      safe: "#16A34A",
      caution: "#D97706",
      danger: "#DC2626",
    },
    border: {
      default: "#E4E4E7",
      strong: "#D4D4D8",
    },
  },
  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    "2xl": 32,
  },
  typography: {
    fontFamily: {
      sans: "System",
      mono: "Menlo",
    },
    fontSize: {
      xs: 12,
      sm: 14,
      base: 16,
      lg: 20,
      xl: 24,
      "2xl": 32,
    },
    fontWeight: {
      normal: "400" as const,
      medium: "500" as const,
      semibold: "600" as const,
      bold: "700" as const,
    },
    lineHeight: {
      tight: 1.25,
      normal: 1.5,
      relaxed: 1.625,
    },
  },
} as const;

export type DesignTokens = typeof designTokens;
