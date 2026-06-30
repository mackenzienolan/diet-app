import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import type { ActivityLevel, GoalType } from "@diet-app/domain";
import { Button, Card, Input, ListRow, Text } from "@diet-app/ui";
import { loadOnboardingDraft, saveOnboardingDraft } from "../../lib/onboarding-draft";
import { ScreenShell } from "../../components/ScreenShell";

const GOAL_OPTIONS: Array<{ type: GoalType; title: string; subtitle: string }> = [
  { type: "weight_loss", title: "Lose weight", subtitle: "Gradual, sustainable progress" },
  { type: "maintenance", title: "Maintain", subtitle: "Stay steady and aware" },
  { type: "weight_gain", title: "Gain muscle", subtitle: "Build strength with consistency" },
  { type: "awareness", title: "Awareness", subtitle: "Learn without strict targets" },
];

const ACTIVITY_OPTIONS: ActivityLevel[] = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
];

export default function GoalScreen() {
  const router = useRouter();
  const [goalType, setGoalType] = useState<GoalType>("maintenance");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [weightKg, setWeightKg] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [ageYears, setAgeYears] = useState("");
  const [sex, setSex] = useState<"male" | "female" | "other">("female");

  useEffect(() => {
    trackEvent(AnalyticsEvents.GOAL_SETUP_STARTED);
    loadOnboardingDraft().then((draft) => {
      if (!draft) {
        return;
      }
      if (draft.goalType) setGoalType(draft.goalType);
      if (draft.activityLevel) setActivityLevel(draft.activityLevel);
      if (draft.weightKg) setWeightKg(String(draft.weightKg));
      if (draft.heightCm) setHeightCm(String(draft.heightCm));
      if (draft.ageYears) setAgeYears(String(draft.ageYears));
      if (draft.sex) setSex(draft.sex as "male" | "female" | "other");
    });
  }, []);

  async function handleContinue() {
    await saveOnboardingDraft({
      step: "profile",
      goalType,
      activityLevel,
      weightKg: Number(weightKg),
      heightCm: Number(heightCm),
      ageYears: Number(ageYears),
      sex,
      awarenessMode: goalType === "awareness",
      updatedAt: new Date().toISOString(),
    });
    router.push("/(onboarding)/safety");
  }

  return (
    <ScreenShell>
      <Text variant="title">Choose your goal</Text>
      <Text variant="body">Pick what feels right today. You can change this later.</Text>
      <Card variant="muted">
        {GOAL_OPTIONS.map((option) => (
          <ListRow
            key={option.type}
            title={option.title}
            subtitle={option.subtitle}
            trailing={goalType === option.type ? <Text variant="label">Selected</Text> : undefined}
            onPress={() => setGoalType(option.type)}
          />
        ))}
      </Card>
      {goalType !== "awareness" ? (
        <>
          <Text variant="label">Profile for estimates</Text>
          <Input
            label="Weight (kg)"
            keyboardType="decimal-pad"
            value={weightKg}
            onChangeText={setWeightKg}
          />
          <Input
            label="Height (cm)"
            keyboardType="decimal-pad"
            value={heightCm}
            onChangeText={setHeightCm}
          />
          <Input label="Age" keyboardType="number-pad" value={ageYears} onChangeText={setAgeYears} />
          <Card variant="muted">
            {(["female", "male", "other"] as const).map((value) => (
              <ListRow
                key={value}
                title={value.replace("_", " ")}
                trailing={sex === value ? <Text variant="label">Selected</Text> : undefined}
                onPress={() => setSex(value)}
              />
            ))}
          </Card>
          <Text variant="label">Activity level</Text>
          <Card variant="muted">
            {ACTIVITY_OPTIONS.map((level) => (
              <ListRow
                key={level}
                title={level.replace("_", " ")}
                trailing={activityLevel === level ? <Text variant="label">Selected</Text> : undefined}
                onPress={() => setActivityLevel(level)}
              />
            ))}
          </Card>
        </>
      ) : null}
      <Button label="Continue" onPress={handleContinue} />
    </ScreenShell>
  );
}
