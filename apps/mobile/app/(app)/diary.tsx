import { Link } from "expo-router";
import { Button, CalorieRange, MacroRow, NoFoodsLoggedTodayEmptyState, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function DiaryScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Diary</Text>
      <CalorieRange current={0} target={2000} />
      <MacroRow label="Protein" currentGrams={0} targetGrams={120} />
      <NoFoodsLoggedTodayEmptyState />
      <Link href="/(app)/add-food" asChild>
        <Button label="Add food" />
      </Link>
    </ScreenShell>
  );
}
