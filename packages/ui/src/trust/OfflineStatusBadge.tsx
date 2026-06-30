import { Badge } from "../components/Badge";

export type OfflineStatusBadgeProps = {
  isOffline: boolean;
};

export function OfflineStatusBadge({ isOffline }: OfflineStatusBadgeProps) {
  if (!isOffline) {
    return null;
  }

  return (
    <Badge
      label="Offline"
      variant="private"
      accessibilityLabel="Offline. Changes are saved on this device."
    />
  );
}
