import { Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { tokens } from "../tokens";
import { Text } from "./Text";

export type ListRowProps = Omit<PressableProps, "children"> & {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  showChevron?: boolean;
};

export function ListRow({
  title,
  subtitle,
  trailing,
  showChevron = false,
  disabled,
  style,
  ...props
}: ListRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={(state) => {
        const resolved = [
          styles.row,
          state.pressed && !disabled && styles.pressed,
          disabled && styles.disabled,
        ];
        if (typeof style === "function") {
          return [...resolved, style(state)];
        }
        return [...resolved, style];
      }}
      {...props}
    >
      <View style={styles.content}>
        <Text variant="body">{title}</Text>
        {subtitle ? (
          <Text variant="muted" style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {showChevron ? (
        <Text variant="muted" accessibilityElementsHidden>
          ›
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.lg,
    minHeight: 48,
    gap: tokens.spacing.md,
  },
  pressed: {
    backgroundColor: tokens.colors.surface.muted,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flex: 1,
  },
  subtitle: {
    marginTop: tokens.spacing.xs,
  },
});
