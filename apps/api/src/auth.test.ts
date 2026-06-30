import { describe, expect, test } from "bun:test";
import { createApp, createMemoryProfileStore, createTestAuth } from "./app";

describe("auth routes", () => {
  const profileStore = createMemoryProfileStore();
  const auth = createTestAuth();
  const app = createApp({ auth, profileStore });

  test("POST /api/auth/sign-up/email creates account", async () => {
    const response = await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@example.com",
        password: "securepass123",
        name: "Test User",
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { user?: { email: string } };
    expect(body.user?.email).toBe("test@example.com");
  });

  test("POST /api/auth/sign-in/email succeeds with valid credentials", async () => {
    await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "signin@example.com",
        password: "securepass123",
        name: "Sign In User",
      }),
    });

    const response = await app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "signin@example.com",
        password: "securepass123",
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { user?: { email: string } };
    expect(body.user?.email).toBe("signin@example.com");
  });

  test("POST /api/auth/sign-in/email rejects invalid credentials", async () => {
    await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "invalid@example.com",
        password: "securepass123",
        name: "Invalid User",
      }),
    });

    const response = await app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "invalid@example.com",
        password: "wrong-password",
      }),
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  test("GET /v1/me returns current user when authenticated", async () => {
    const signUp = await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "me@example.com",
        password: "securepass123",
        name: "Me User",
      }),
    });

    const signUpBody = (await signUp.json()) as { token?: string };
    const token = signUpBody.token;
    expect(token).toBeTruthy();

    const response = await app.request("/v1/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: { email: string } };
    expect(body.user.email).toBe("me@example.com");
  });
});

describe("goal profile routes", () => {
  const profileStore = createMemoryProfileStore();
  const auth = createTestAuth();
  const app = createApp({ auth, profileStore });

  async function authHeaders(email: string) {
    const signUp = await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: "securepass123",
        name: "Goal User",
      }),
    });
    const signUpBody = (await signUp.json()) as { token?: string };
    const token = signUpBody.token;
    return { Authorization: `Bearer ${token}` };
  }

  test("PUT /v1/profile/goal rejects unsafe targets", async () => {
    const headers = await authHeaders("unsafe@example.com");
    const response = await app.request("/v1/profile/goal", {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        goalType: "weight_loss",
        activityLevel: "sedentary",
        pace: "aggressive",
        weightKg: 80,
        heightCm: 175,
        ageYears: 35,
        sex: "female",
        targetCalories: 900,
        safetyWarningsAcknowledged: true,
      }),
    });

    expect(response.status).toBe(422);
    const body = (await response.json()) as { errors: Array<{ code: string }> };
    expect(body.errors.some((error) => error.code === "unsafe_target_calories")).toBe(true);
  });

  test("PUT /v1/profile/goal accepts awareness mode", async () => {
    const headers = await authHeaders("aware@example.com");
    const response = await app.request("/v1/profile/goal", {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        goalType: "awareness",
        activityLevel: "moderate",
        weightKg: 70,
        heightCm: 170,
        ageYears: 30,
        sex: "male",
        awarenessMode: true,
        gentleMode: false,
        calorieDisplayMode: "hidden",
        safetyWarningsAcknowledged: true,
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      goalProfile: { awarenessMode: boolean; gentleMode: boolean; calorieDisplayMode: string };
    };
    expect(body.goalProfile.awarenessMode).toBe(true);
    expect(body.goalProfile.calorieDisplayMode).toBe("hidden");
  });

  test("PUT /v1/profile/goal saves gentle mode preference", async () => {
    const headers = await authHeaders("gentle@example.com");
    const save = await app.request("/v1/profile/goal", {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        goalType: "maintenance",
        activityLevel: "moderate",
        weightKg: 70,
        heightCm: 170,
        ageYears: 30,
        sex: "male",
        gentleMode: true,
        calorieDisplayMode: "weekly",
        safetyWarningsAcknowledged: true,
      }),
    });
    expect(save.status).toBe(200);

    const me = await app.request("/v1/me", { headers });
    const body = (await me.json()) as {
      goalProfile: { gentleMode: boolean; calorieDisplayMode: string };
    };
    expect(body.goalProfile.gentleMode).toBe(true);
    expect(body.goalProfile.calorieDisplayMode).toBe("weekly");
  });
});
