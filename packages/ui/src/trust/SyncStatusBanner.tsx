import { StyleSheet, View } from "react-native";
import { tokens } from "../tokens";
import { Text } from "../components/Text";

export type SyncStatus = "idle" | "syncing" | "failed" | "offline";

export type SyncStatusBannerProps = {
  status: SyncStatus;
  pendingCount?: number;
};

const MESSAGES: Record<SyncStatus, { title: string; body: string }> = {
  idle: { title: "Up to date", body: "Your diary is synced." },
  syncing: { title: "Syncing", body: "Saving your latest changes…" },
  failed: {
    title: "Sync paused",
    body: "Your diary is still available. We will retry when you are back online.",
  },
  offline: {
    title: "Offline",
    body: "Changes are saved on this device and will sync when you reconnect.",
  },
};

export function SyncStatusBanner({ status, pendingCount }: SyncStatusBannerProps) {
  const message = MESSAGES[status];
  const pendingNote =
    pendingCount && pendingCount > 0 ? `${pendingCount} change${pendingCount === 1 ? "" : "s"} waiting` : null;

  return (
    <View
      style={[styles.banner, status === "failed" && styles.failed, status === "offline" && styles.offline]}
      accessibilityRole="alert"
      accessibilityLabel={`${message.title}. ${message.body}${pendingNote ? ` ${pendingNote}.` : ""}`}
    >
      <Text variant="label">{message.title}</Text>
      <Text variant="caption">{message.body}</Text>
      {pendingNote ? <Text variant="muted">{pendingNote}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: tokens.colors.surface.muted,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.md,
    gap: tokens.spacing.xs,
  },
  failed: {
    borderLeftWidth: 3,
    borderLeftColor: tokens.colors.trust.warning,
  },
  offline: {
    borderLeftWidth: 3,
    borderLeftColor: tokens.colors.trust.private,
  },
});
