import { Link } from "expo-router";
import { Divider, ListRow, OfflineStatusBadge, SyncStatusBanner, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function SettingsScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Settings</Text>
      <OfflineStatusBadge isOffline={false} />
      <SyncStatusBanner status="idle" />
      <Divider />
      <ListRow title="Account" subtitle="Profile and sign-in" showChevron />
      <ListRow title="Gentle mode" subtitle="On" showChevron />
      <Link href="/(public)/welcome">
        <Text variant="caption">Sign out (placeholder)</Text>
      </Link>
    </ScreenShell>
  );
}
