import { StyleSheet, View, type ViewProps } from "react-native";
import { tokens } from "../tokens";

export type DividerProps = ViewProps & {
  inset?: boolean;
};

export function Divider({ inset = false, style, ...props }: DividerProps) {
  return (
    <View
      accessibilityRole="none"
      style={[styles.base, inset && styles.inset, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: tokens.colors.border.default,
    width: "100%",
  },
  inset: {
    marginLeft: tokens.spacing.lg,
  },
});
