import { StyleSheet, View } from "react-native";
import { tokens } from "../tokens";
import { Text } from "../components/Text";

export type CalorieRangeProps = {
  current: number;
  target?: number;
  floor?: number;
  showFloorWarning?: boolean;
};

export function CalorieRange({ current, target, floor, showFloorWarning = false }: CalorieRangeProps) {
  const roundedCurrent = Math.round(current);

  return (
    <View
      style={styles.container}
      accessibilityLabel={
        target !== undefined
          ? `Calories: ${roundedCurrent} of ${Math.round(target)}`
          : `Calories: ${roundedCurrent}`
      }
    >
      <Text variant="title">{roundedCurrent}</Text>
      {target !== undefined ? (
        <Text variant="caption">of {Math.round(target)} cal goal</Text>
      ) : null}
      {showFloorWarning && floor !== undefined ? (
        <Text variant="muted" style={styles.warning}>
          Below your safe minimum of {Math.round(floor)} cal — consider adding a balanced meal.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: tokens.spacing.xs,
  },
  warning: {
    color: tokens.colors.trust.warning,
    marginTop: tokens.spacing.xs,
  },
});
