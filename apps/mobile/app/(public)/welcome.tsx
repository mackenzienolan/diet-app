import { Link } from "expo-router";
import { Button, Text } from "@diet-app/ui";
import { WELCOME_COPY } from "@diet-app/domain";
import { ScreenShell } from "../../components/ScreenShell";

export default function WelcomeScreen() {
  return (
    <ScreenShell>
      <Text variant="title">{WELCOME_COPY.title}</Text>
      <Text variant="body">{WELCOME_COPY.body}</Text>
      <Link href="/(public)/pricing" asChild>
        <Button label="View pricing and free limits" variant="outline" />
      </Link>
      <Link href="/(auth)/sign-in" asChild>
        <Button label="Sign in" />
      </Link>
    </ScreenShell>
  );
}
