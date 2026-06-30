import { useState } from "react";
import { Link, useRouter } from "expo-router";
import { Button, Input, Text } from "@diet-app/ui";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import { apiClient } from "../../lib/api-client";
import { mapAuthError, validateAuthForm } from "../../lib/auth-form";
import { ScreenShell } from "../../components/ScreenShell";

export default function SignUpScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setFormError(null);
    trackEvent(AnalyticsEvents.SIGNUP_STARTED);
    const validation = validateAuthForm({ email, password });
    setFieldErrors(validation.errors);
    if (!validation.ok) {
      return;
    }

    setLoading(true);
    try {
      await apiClient.signUp({
        email: email.trim(),
        password,
        name: email.trim().split("@")[0] ?? "User",
      });
      trackEvent(AnalyticsEvents.SIGNUP_COMPLETED);
      router.replace("/(onboarding)/goal");
    } catch (error) {
      setFormError(mapAuthError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenShell>
      <Text variant="title">Create account</Text>
      <Text variant="body">
        Account creation only — no health details yet. You already saw pricing and free limits.
      </Text>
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
        placeholder="Choose a password"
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
      <Button label="Create account" loading={loading} onPress={handleSubmit} />
      <Link href="/(public)/pricing" asChild>
        <Button label="Review pricing" variant="outline" />
      </Link>
      <Link href="/(auth)/sign-in" asChild>
        <Button label="Already have an account?" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
