import type { CalorieDisplayMode, GoalPace, GoalType, Sex } from "@diet-app/domain";

export type OnboardingDraft = {
  step: "goal" | "profile" | "safety" | "gentle-mode";
  goalType?: GoalType;
  activityLevel?: "sedentary" | "light" | "moderate" | "active" | "very_active";
  pace?: GoalPace;
  weightKg?: number;
  heightCm?: number;
  ageYears?: number;
  sex?: Sex;
  awarenessMode?: boolean;
  gentleMode?: boolean;
  calorieDisplayMode?: CalorieDisplayMode;
  targetCalories?: number;
  safetyWarningsAcknowledged?: boolean;
  updatedAt: string;
};

const DRAFT_KEY = "diet_app_onboarding_draft";

export type DraftStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

let draftStore: DraftStore | null = null;

export function configureOnboardingDraftStore(store: DraftStore) {
  draftStore = store;
}

export async function loadOnboardingDraft(): Promise<OnboardingDraft | null> {
  if (!draftStore) {
    return null;
  }
  const raw = await draftStore.getItem(DRAFT_KEY);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as OnboardingDraft;
}

export async function saveOnboardingDraft(draft: OnboardingDraft): Promise<void> {
  if (!draftStore) {
    return;
  }
  await draftStore.setItem(
    DRAFT_KEY,
    JSON.stringify({ ...draft, updatedAt: new Date().toISOString() }),
  );
}

export async function clearOnboardingDraft(): Promise<void> {
  if (!draftStore) {
    return;
  }
  await draftStore.removeItem(DRAFT_KEY);
}

export { DRAFT_KEY };
