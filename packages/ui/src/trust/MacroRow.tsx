import { StyleSheet, View } from "react-native";
import { tokens } from "../tokens";
import { ProgressBar } from "../components/ProgressBar";
import { Text } from "../components/Text";

export type MacroRowProps = {
  label: string;
  currentGrams: number;
  targetGrams?: number;
};

export function MacroRow({ label, currentGrams, targetGrams }: MacroRowProps) {
  const progress = targetGrams ? currentGrams / targetGrams : 0;

  return (
    <View style={styles.row} accessibilityLabel={`${label}: ${Math.round(currentGrams)} grams`}>
      <View style={styles.header}>
        <Text variant="label">{label}</Text>
        <Text variant="caption">
          {Math.round(currentGrams)}g
          {targetGrams !== undefined ? ` / ${Math.round(targetGrams)}g` : ""}
        </Text>
      </View>
      {targetGrams !== undefined ? <ProgressBar progress={progress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: tokens.spacing.xs,
    marginBottom: tokens.spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
