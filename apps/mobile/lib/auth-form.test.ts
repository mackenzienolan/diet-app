import { describe, expect, test } from "bun:test";
import { validateAuthForm } from "./auth-form";
import {
  clearOnboardingDraft,
  configureOnboardingDraftStore,
  loadOnboardingDraft,
  saveOnboardingDraft,
} from "./onboarding-draft";

describe("auth form validation", () => {
  test("requires email and password", () => {
    const result = validateAuthForm({ email: "", password: "" });
    expect(result.ok).toBe(false);
    expect(result.errors.email).toBeTruthy();
    expect(result.errors.password).toBeTruthy();
  });

  test("rejects invalid email", () => {
    const result = validateAuthForm({ email: "not-an-email", password: "longenough" });
    expect(result.ok).toBe(false);
    expect(result.errors.email).toContain("valid email");
  });

  test("accepts valid credentials shape", () => {
    const result = validateAuthForm({ email: "user@example.com", password: "securepass123" });
    expect(result.ok).toBe(true);
  });
});

describe("onboarding draft persistence", () => {
  test("draft survives store restart simulation", async () => {
    const memory = new Map<string, string>();
    configureOnboardingDraftStore({
      getItem: async (key) => memory.get(key) ?? null,
      setItem: async (key, value) => {
        memory.set(key, value);
      },
      removeItem: async (key) => {
        memory.delete(key);
      },
    });

    await saveOnboardingDraft({
      step: "goal",
      goalType: "awareness",
      updatedAt: new Date().toISOString(),
    });

    configureOnboardingDraftStore({
      getItem: async (key) => memory.get(key) ?? null,
      setItem: async (key, value) => {
        memory.set(key, value);
      },
      removeItem: async (key) => {
        memory.delete(key);
      },
    });

    const draft = await loadOnboardingDraft();
    expect(draft?.goalType).toBe("awareness");
    await clearOnboardingDraft();
    expect(await loadOnboardingDraft()).toBeNull();
  });
});
