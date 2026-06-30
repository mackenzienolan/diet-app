import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import { validateGoalSafety } from "@diet-app/domain";
import { Button, Card, Text } from "@diet-app/ui";
import { loadOnboardingDraft, saveOnboardingDraft } from "../../lib/onboarding-draft";
import { ScreenShell } from "../../components/ScreenShell";

export default function SafetyScreen() {
  const router = useRouter();
  const [warnings, setWarnings] = useState<Array<{ code: string; message: string }>>([]);
  const [errors, setErrors] = useState<Array<{ code: string; message: string }>>([]);
  const [recommendedCalories, setRecommendedCalories] = useState<number | null>(null);

  useEffect(() => {
    loadOnboardingDraft().then((draft) => {
      if (!draft?.goalType) {
        return;
      }
      const result = validateGoalSafety({
        bmrInput:
          draft.goalType === "awareness"
            ? undefined
            : {
                weightKg: draft.weightKg ?? 70,
                heightCm: draft.heightCm ?? 170,
                ageYears: draft.ageYears ?? 30,
                sex: draft.sex ?? "female",
              },
        goalType: draft.goalType,
        activityLevel: draft.activityLevel ?? "moderate",
        pace: draft.pace,
        awarenessMode: draft.awarenessMode ?? draft.goalType === "awareness",
        gentleMode: draft.gentleMode ?? false,
      });
      setWarnings(result.warnings);
      setErrors(result.errors);
      setRecommendedCalories(result.recommendedCalories);
      if (result.warnings.length > 0) {
        trackEvent(AnalyticsEvents.GOAL_SAFETY_WARNING_SHOWN, {
          warningCount: result.warnings.length,
        });
      }
    });
  }, []);

  async function handleContinue() {
    const draft = await loadOnboardingDraft();
    if (!draft) {
      return;
    }
    await saveOnboardingDraft({
      ...draft,
      step: "safety",
      safetyWarningsAcknowledged: true,
      targetCalories: recommendedCalories ?? draft.targetCalories,
      updatedAt: new Date().toISOString(),
    });
    router.push("/(onboarding)/gentle-mode");
  }

  return (
    <ScreenShell>
      <Text variant="title">Safety first</Text>
      <Card variant="muted">
        <Text variant="body">
          This app supports healthy tracking. It is not medical advice. Unsafe targets are blocked
          on the server before saving.
        </Text>
      </Card>
      {recommendedCalories ? (
        <Card>
          <Text variant="label">Suggested daily calories</Text>
          <Text variant="title">{Math.round(recommendedCalories)} kcal</Text>
        </Card>
      ) : null}
      {warnings.map((warning) => (
        <Card key={warning.code} variant="muted">
          <Text variant="body">{warning.message}</Text>
        </Card>
      ))}
      {errors.map((error) => (
        <Card key={error.code}>
          <Text variant="body">{error.message}</Text>
        </Card>
      ))}
      <Button label="I understand — continue" onPress={handleContinue} disabled={errors.length > 0} />
    </ScreenShell>
  );
}
