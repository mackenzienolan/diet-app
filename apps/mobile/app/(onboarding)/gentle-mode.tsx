import { Link } from "expo-router";
import { Button, GentleModeNotice, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function GentleModeScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Gentle mode</Text>
      <GentleModeNotice />
      <Text variant="body">
        Gentle mode hides aggressive deficit messaging and focuses on consistency over perfection.
      </Text>
      <Link href="/(app)/diary" asChild>
        <Button label="Enter diary" />
      </Link>
    </ScreenShell>
  );
}
