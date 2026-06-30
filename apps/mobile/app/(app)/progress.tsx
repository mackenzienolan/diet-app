import { ProgressBar, Text } from "@diet-app/ui";
import { ScreenShell } from "../../components/ScreenShell";

export default function ProgressScreen() {
  return (
    <ScreenShell>
      <Text variant="title">Progress</Text>
      <Text variant="body">Track trends over time. Weight and habit charts arrive in a later release.</Text>
      <ProgressBar progress={0.4} label="Weekly logging consistency" showPercentage />
    </ScreenShell>
  );
}
