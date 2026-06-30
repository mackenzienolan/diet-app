import { Link } from "expo-router";
import { Button, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function WelcomeScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Welcome</Text>
      <Text variant="body">
        A calm place to track nutrition without pressure. Start when you are ready.
      </Text>
      <Link href="/(public)/pricing" asChild>
        <Button label="View pricing" variant="outline" />
      </Link>
      <Link href="/(auth)/sign-in" asChild>
        <Button label="Sign in" />
      </Link>
    </ScreenShell>
  );
}
