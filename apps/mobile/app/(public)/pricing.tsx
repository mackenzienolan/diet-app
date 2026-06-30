import { Link } from "expo-router";
import { Button, Card, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function PricingScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Pricing</Text>
      <Card>
        <Text variant="label">Free</Text>
        <Text variant="body">Core diary and progress tracking.</Text>
      </Card>
      <Card variant="elevated">
        <Text variant="label">Premium</Text>
        <Text variant="body">AI scans and advanced insights — coming soon.</Text>
      </Card>
      <Link href="/(auth)/sign-up" asChild>
        <Button label="Create account" />
      </Link>
    </ScreenShell>
  );
}
