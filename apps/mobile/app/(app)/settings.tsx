import { useEffect, useState } from "react";
import { Link, useRouter } from "expo-router";
import { Divider, ListRow, OfflineStatusBadge, SyncStatusBanner, Text } from "@diet-app/ui";
import { apiClient } from "../../lib/api-client";
import { ScreenShell } from "../../components/ScreenShell";

export default function SettingsScreen() {
  const router = useRouter();
  const [email, setEmail] = useState<string>("—");
  const [gentleModeLabel, setGentleModeLabel] = useState("Off");

  useEffect(() => {
    apiClient
      .getMe()
      .then((profile) => {
        setEmail(profile.user.email);
        const goal = profile.goalProfile as { gentleMode?: boolean } | null;
        setGentleModeLabel(goal?.gentleMode ? "On" : "Off");
      })
      .catch(() => {
        setEmail("Sign in to view account");
      });
  }, []);

  async function handleSignOut() {
    await apiClient.signOut();
    router.replace("/(public)/welcome");
  }

  return (
    <ScreenShell>
      <Text variant="title">Settings</Text>
      <OfflineStatusBadge isOffline={false} />
      <SyncStatusBanner status="idle" />
      <Divider />
      <ListRow title="Account" subtitle={email} showChevron />
      <ListRow title="Subscription and pricing" subtitle="Private beta — billing not active" showChevron />
      <ListRow title="Export data" subtitle="Coming in a future release" showChevron />
      <ListRow title="Delete account" subtitle="Coming in a future release" showChevron />
      <ListRow title="Gentle mode" subtitle={gentleModeLabel} showChevron />
      <Divider />
      <Text variant="body">
        Privacy: food logs stay on your device first. AI meal photos are processed only when you
        choose to scan and can be deleted with your account.
      </Text>
      <Link href="/(public)/pricing" asChild>
        <Text variant="caption">View pricing</Text>
      </Link>
      <Text variant="caption" onPress={handleSignOut} accessibilityRole="button">
        Sign out
      </Text>
    </ScreenShell>
  );
}
