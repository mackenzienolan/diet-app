import { StyleSheet } from "react-native";
import { tokens } from "../tokens";
import { Card } from "../components/Card";
import { Text } from "../components/Text";

export type GentleModeNoticeProps = {
  message?: string;
};

export function GentleModeNotice({
  message = "Gentle mode is on. We focus on consistency, not perfection.",
}: GentleModeNoticeProps) {
  return (
    <Card variant="muted" style={styles.card} accessibilityRole="text">
      <Text variant="label">Gentle mode</Text>
      <Text variant="body" style={styles.message}>
        {message}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: tokens.spacing.xs,
  },
  message: {
    color: tokens.colors.text.secondary,
  },
});
