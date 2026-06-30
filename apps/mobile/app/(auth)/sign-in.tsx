import { Link } from "expo-router";
import { Button, Input, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function SignInScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Sign in</Text>
      <Text variant="body">Welcome back. Auth will connect in a later release.</Text>
      <Input label="Email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
      <Input label="Password" placeholder="••••••••" secureTextEntry />
      <Button label="Continue" disabled />
      <Link href="/(auth)/sign-up" asChild>
        <Button label="Create account" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
