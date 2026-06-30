import { StyleSheet, View, type ViewProps } from "react-native";
import { tokens } from "../tokens";
import { Button, type ButtonProps } from "./Button";
import { Text } from "./Text";

export type EmptyStateProps = ViewProps & {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: ButtonProps["onPress"];
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  style,
  ...props
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]} accessibilityRole="text" {...props}>
      <Text variant="title" style={styles.title}>
        {title}
      </Text>
      <Text variant="body" style={styles.description}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="outline" onPress={onAction} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacing.xl,
  },
  title: {
    textAlign: "center",
    marginBottom: tokens.spacing.sm,
  },
  description: {
    textAlign: "center",
    color: tokens.colors.text.secondary,
    marginBottom: tokens.spacing.lg,
  },
  action: {
    minWidth: 160,
  },
});
