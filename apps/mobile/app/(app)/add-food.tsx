import { Link } from "expo-router";
import { Button, Input, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function AddFoodScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Add food</Text>
      <Text variant="body">Search or pick a recent food. Food search connects in a later release.</Text>
      <Input label="Search" placeholder="e.g. oatmeal, banana" />
      <Link href="/(app)/scan" asChild>
        <Button label="Scan with camera" variant="outline" />
      </Link>
      <Link href="/(app)/diary" asChild>
        <Button label="Back to diary" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
