import { useState } from "react";
import { Link, useRouter } from "expo-router";
import { Button, Input, Text } from "@diet-app/ui";
import { apiClient } from "../../lib/api-client";
import { mapAuthError, validateAuthForm } from "../../lib/auth-form";
import { ScreenShell } from "../../components/ScreenShell";

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setFormError(null);
    const validation = validateAuthForm({ email, password });
    setFieldErrors(validation.errors);
    if (!validation.ok) {
      return;
    }

    setLoading(true);
    try {
      await apiClient.signIn({ email: email.trim(), password });
      router.replace("/(onboarding)/goal");
    } catch (error) {
      setFormError(mapAuthError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenShell>
      <Text variant="title">Sign in</Text>
      <Text variant="body">Welcome back. Your health details stay separate from account setup.</Text>
      <Input
        label="Email"
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email}
      />
      <Input
        label="Password"
        placeholder="••••••••"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        error={fieldErrors.password}
      />
      {formError ? (
        <Text variant="muted" accessibilityRole="alert">
          {formError}
        </Text>
      ) : null}
      <Button label="Sign in" loading={loading} onPress={handleSubmit} />
      <Link href="/(public)/pricing" asChild>
        <Button label="View pricing" variant="outline" />
      </Link>
      <Link href="/(auth)/sign-up" asChild>
        <Button label="Create account" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
