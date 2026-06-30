import { Link } from "expo-router";
import { Button, Input, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function SignUpScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Create account</Text>
      <Text variant="body">Set up your account when auth is ready.</Text>
      <Input label="Email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
      <Input label="Password" placeholder="Choose a password" secureTextEntry />
      <Link href="/(onboarding)/goal" asChild>
        <Button label="Continue to onboarding" variant="outline" />
      </Link>
    </ScreenShell>
  );
}
