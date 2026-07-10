import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import type { CalorieDisplayMode } from "@diet-app/domain";
import { Button, Card, GentleModeNotice, ListRow, Text } from "@diet-app/ui";
import { apiClient } from "../../lib/api-client";
import {
  clearOnboardingDraft,
  loadOnboardingDraft,
  saveOnboardingDraft,
} from "../../lib/onboarding-draft";
import { fetchFeatureFlags, getCachedFeatureFlags } from "../../lib/feature-flags";
import { ScreenShell } from "../../components/ScreenShell";

const DISPLAY_MODES: Array<{ mode: CalorieDisplayMode; title: string; subtitle: string }> = [
  { mode: "normal", title: "Show calories normally", subtitle: "Daily calorie totals visible" },
  {
    mode: "weekly",
    title: "Weekly emphasis",
    subtitle: "Calories with a weekly perspective",
  },
  {
    mode: "hidden",
    title: "Hide calorie totals",
    subtitle: "Emphasize protein, consistency, and meal logging",
  },
];

function gentlePromptCopy(variant: string): string {
  if (variant === "soft") {
    return "Optional: soften how calorie information appears. You can change this later.";
  }
  if (variant === "explicit") {
    return "Gentle mode hides daily calorie pressure and focuses on protein and consistency.";
  }
  return "Choose how calorie information appears. You can change this later in settings.";
}

export default function GentleModeScreen() {
  const router = useRouter();
  const [gentleMode, setGentleMode] = useState(true);
  const [calorieDisplayMode, setCalorieDisplayMode] = useState<CalorieDisplayMode>("weekly");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [promptVariant, setPromptVariant] = useState(
    getCachedFeatureFlags().gentleModePromptVariant,
  );

  useEffect(() => {
    loadOnboardingDraft().then((draft) => {
      if (draft?.gentleMode !== undefined) {
        setGentleMode(draft.gentleMode);
      }
      if (draft?.calorieDisplayMode) {
        setCalorieDisplayMode(draft.calorieDisplayMode);
      }
    });
    void fetchFeatureFlags().then((flags) => setPromptVariant(flags.gentleModePromptVariant));
  }, []);

  async function handleFinish() {
    setError(null);
    setLoading(true);
    trackEvent(AnalyticsEvents.GENTLE_MODE_SELECTED, {
      gentleMode,
      calorieDisplayMode,
      gentleModePromptVariant: promptVariant,
    });

    const draft = await loadOnboardingDraft();
    if (!draft?.goalType) {
      setError("Onboarding draft missing. Go back and choose a goal.");
      setLoading(false);
      return;
    }

    const payload = {
      goalType: draft.goalType,
      activityLevel: draft.activityLevel ?? "moderate",
      pace: draft.pace,
      weightKg: draft.weightKg ?? 70,
      heightCm: draft.heightCm ?? 170,
      ageYears: draft.ageYears ?? 30,
      sex: draft.sex ?? "female",
      awarenessMode: draft.awarenessMode ?? draft.goalType === "awareness",
      gentleMode,
      calorieDisplayMode,
      targetCalories: draft.targetCalories,
      safetyWarningsAcknowledged: draft.safetyWarningsAcknowledged ?? true,
    };

    await saveOnboardingDraft({
      ...draft,
      step: "gentle-mode",
      gentleMode,
      calorieDisplayMode,
      updatedAt: new Date().toISOString(),
    });

    try {
      await apiClient.saveGoalProfile(payload);
      trackEvent(AnalyticsEvents.GOAL_SETUP_COMPLETED);
      await clearOnboardingDraft();
      router.replace("/(app)/diary");
    } catch {
      setOffline(true);
      setError(
        "Could not save to the server. Your draft is saved locally — reconnect to finish syncing.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenShell>
      <Text variant="title">Gentle mode</Text>
      <GentleModeNotice />
      <Text variant="body">{gentlePromptCopy(promptVariant)}</Text>
      <Card variant="muted">
        <ListRow
          title="Enable gentle mode"
          subtitle="Softer deficit messaging and consistency focus"
          trailing={<Text variant="label">{gentleMode ? "On" : "Off"}</Text>}
          onPress={() => setGentleMode((value) => !value)}
        />
      </Card>
      <Card variant="muted">
        {DISPLAY_MODES.map((option) => (
          <ListRow
            key={option.mode}
            title={option.title}
            subtitle={option.subtitle}
            trailing={
              calorieDisplayMode === option.mode ? <Text variant="label">Selected</Text> : undefined
            }
            onPress={() => setCalorieDisplayMode(option.mode)}
          />
        ))}
      </Card>
      {offline ? (
        <Text variant="muted">
          Offline: local onboarding steps are saved. Server save requires a connection.
        </Text>
      ) : null}
      {error ? (
        <Text variant="muted" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label="Save and enter diary" loading={loading} onPress={handleFinish} />
    </ScreenShell>
  );
}
