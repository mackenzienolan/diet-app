import type { ButtonProps } from "../components/Button";
import { EmptyState } from "../components/EmptyState";

export function NoFoodsLoggedTodayEmptyState(props: { onAddFood?: ButtonProps["onPress"] }) {
  return (
    <EmptyState
      title="Nothing logged yet today"
      description="When you are ready, add a meal or snack. There is no rush."
      actionLabel={props.onAddFood ? "Add food" : undefined}
      onAction={props.onAddFood}
    />
  );
}

export function NoRecentFoodsEmptyState(props: { onSearch?: ButtonProps["onPress"] }) {
  return (
    <EmptyState
      title="No recent foods"
      description="Foods you log will appear here for quick access."
      actionLabel={props.onSearch ? "Search foods" : undefined}
      onAction={props.onSearch}
    />
  );
}

export function OfflineChangesSavedEmptyState() {
  return (
    <EmptyState
      title="Saved on this device"
      description="You are offline. Your changes are stored locally and will sync when you reconnect."
    />
  );
}

export function SyncFailedDiaryAvailableEmptyState() {
  return (
    <EmptyState
      title="Sync is taking a break"
      description="We could not reach the server, but your diary is still here and editable."
    />
  );
}

export function AiScansUnavailableEmptyState(props: { reason?: "limit" | "network" }) {
  const description =
    props.reason === "limit"
      ? "You have reached your scan limit for now. You can still log food manually."
      : "AI scans need a connection. Try again when you are online, or log food manually.";

  return <EmptyState title="AI scans unavailable" description={description} />;
}
