import { Link } from "expo-router";
import { Button, Card, ListRow, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function GoalScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Choose your goal</Text>
      <Text variant="body">Pick what feels right today. You can change this later.</Text>
      <Card variant="muted">
        <ListRow title="Weight loss" subtitle="Gradual, sustainable progress" />
        <ListRow title="Maintenance" subtitle="Stay steady and aware" />
        <ListRow title="Awareness" subtitle="Learn without strict targets" />
      </Card>
      <Link href="/(onboarding)/safety" asChild>
        <Button label="Continue" />
      </Link>
    </ScreenShell>
  );
}
