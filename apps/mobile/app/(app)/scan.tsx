import { Link } from "expo-router";
import { AiScansUnavailableEmptyState, Button, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function ScanScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Scan food</Text>
      <AiScansUnavailableEmptyState reason="network" />
      <Link href="/(app)/add-food" asChild>
        <Button label="Add food manually" variant="outline" />
      </Link>
    </ScreenShell>
  );
}
