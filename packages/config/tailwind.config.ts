import type { Config } from "tailwindcss";
import { designTokens } from "./src/design-tokens";

const config: Config = {
  content: [],
  theme: {
    extend: {
      colors: {
        background: designTokens.colors.surface.app,
        foreground: designTokens.colors.text.primary,
        card: designTokens.colors.surface.card,
        muted: designTokens.colors.surface.muted,
        primary: designTokens.colors.brand.primary,
        "primary-foreground": designTokens.colors.text.inverse,
        secondary: designTokens.colors.text.secondary,
        border: designTokens.colors.border.default,
        trust: designTokens.colors.trust,
        safety: designTokens.colors.safety,
      },
      borderRadius: {
        sm: `${designTokens.radius.sm}px`,
        md: `${designTokens.radius.md}px`,
        lg: `${designTokens.radius.lg}px`,
        xl: `${designTokens.radius.xl}px`,
      },
      spacing: {
        xs: `${designTokens.spacing.xs}px`,
        sm: `${designTokens.spacing.sm}px`,
        md: `${designTokens.spacing.md}px`,
        lg: `${designTokens.spacing.lg}px`,
        xl: `${designTokens.spacing.xl}px`,
        "2xl": `${designTokens.spacing["2xl"]}px`,
      },
      fontSize: {
        xs: [`${designTokens.typography.fontSize.xs}px`, { lineHeight: String(designTokens.typography.lineHeight.normal) }],
        sm: [`${designTokens.typography.fontSize.sm}px`, { lineHeight: String(designTokens.typography.lineHeight.normal) }],
        base: [`${designTokens.typography.fontSize.base}px`, { lineHeight: String(designTokens.typography.lineHeight.normal) }],
        lg: [`${designTokens.typography.fontSize.lg}px`, { lineHeight: String(designTokens.typography.lineHeight.tight) }],
        xl: [`${designTokens.typography.fontSize.xl}px`, { lineHeight: String(designTokens.typography.lineHeight.tight) }],
        "2xl": [`${designTokens.typography.fontSize["2xl"]}px`, { lineHeight: String(designTokens.typography.lineHeight.tight) }],
      },
    },
  },
  plugins: [],
};

export default config;
