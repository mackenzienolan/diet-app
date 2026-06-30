export const UI_VERSION = "0.0.0";

export const tokens = {
  colors: {
    background: "hsl(0 0% 100%)",
    foreground: "hsl(222 47% 11%)",
    primary: "hsl(142 76% 36%)",
    muted: "hsl(210 40% 96%)",
  },
  radius: {
    sm: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
  },
} as const;

export type ButtonVariant = "default" | "outline" | "ghost";

export type ButtonProps = {
  label: string;
  variant?: ButtonVariant;
  onPress?: () => void;
};

export function Button({ label, variant = "default", onPress }: ButtonProps) {
  return {
    type: "button" as const,
    props: { label, variant, onPress },
  };
}
