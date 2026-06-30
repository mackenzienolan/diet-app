import { Link } from "expo-router";
import { Button, Card, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function SafetyScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Safety first</Text>
      <Card variant="muted">
        <Text variant="body">
          This app supports healthy tracking. It is not medical advice. If you have concerns about
          eating or health, please consult a professional.
        </Text>
      </Card>
      <Link href="/(onboarding)/gentle-mode" asChild>
        <Button label="I understand — continue" />
      </Link>
    </ScreenShell>
  );
}
