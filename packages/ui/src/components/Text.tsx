import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import { textVariants } from "../theme";

export type TextVariant = keyof typeof textVariants;

export type TextProps = RNTextProps & {
  variant?: TextVariant;
};

export function Text({ variant = "body", style, ...props }: TextProps) {
  return <RNText style={[textVariants[variant], style]} {...props} />;
}
