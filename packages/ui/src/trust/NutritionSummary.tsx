import { StyleSheet, View } from "react-native";
import { tokens } from "../tokens";
import { Text } from "../components/Text";
import { ConfidenceBadge } from "./SourceBadge";
import { SourceBadge } from "./SourceBadge";
import type { ConfidenceLabel, FoodSourceType } from "@diet-app/domain";

export type NutritionSummaryProps = {
  calories: number;
  proteinGrams?: number;
  carbsGrams?: number;
  fatGrams?: number;
  sourceType: FoodSourceType;
  confidence: ConfidenceLabel;
};

export function NutritionSummary({
  calories,
  proteinGrams,
  carbsGrams,
  fatGrams,
  sourceType,
  confidence,
}: NutritionSummaryProps) {
  return (
    <View style={styles.container} accessibilityRole="summary">
      <Text variant="title">{Math.round(calories)} cal</Text>
      <View style={styles.macros}>
        {proteinGrams !== undefined ? (
          <Text variant="caption">Protein {Math.round(proteinGrams)}g</Text>
        ) : null}
        {carbsGrams !== undefined ? (
          <Text variant="caption">Carbs {Math.round(carbsGrams)}g</Text>
        ) : null}
        {fatGrams !== undefined ? (
          <Text variant="caption">Fat {Math.round(fatGrams)}g</Text>
        ) : null}
      </View>
      <View style={styles.badges}>
        <SourceBadge sourceType={sourceType} />
        <ConfidenceBadge confidence={confidence} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: tokens.spacing.sm,
  },
  macros: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.md,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
});
