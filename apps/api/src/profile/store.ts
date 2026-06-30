import { eq } from "drizzle-orm";
import { createDb, goalProfiles, users } from "@diet-app/db";
import type { OnboardingGoalInput } from "@diet-app/domain";
import { validateOnboardingGoalInput } from "@diet-app/domain";

export type Db = ReturnType<typeof createDb>;

export type GoalProfileRecord = {
  id: string;
  userId: string;
  goalType: string;
  targetCalories: number | null;
  proteinTargetGrams: number | null;
  carbohydrateTargetGrams: number | null;
  fatTargetGrams: number | null;
  activityLevel: string;
  pace: string | null;
  awarenessMode: boolean;
  gentleMode: boolean;
  calorieDisplayMode: string;
  weightKg: number | null;
  safetyWarningsAcknowledged: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserRecord = {
  id: string;
  authUserId: string | null;
  email: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProfileStore = {
  ensureUserForAuth: (authUser: { id: string; email: string; name: string }) => Promise<UserRecord>;
  getUserByAuthId: (authUserId: string) => Promise<UserRecord | null>;
  getGoalProfile: (userId: string) => Promise<GoalProfileRecord | null>;
  saveGoalProfile: (userId: string, input: OnboardingGoalInput) => Promise<{
    ok: true;
    profile: GoalProfileRecord;
  } | {
    ok: false;
    status: 400 | 422;
    errors: Array<{ code: string; message: string }>;
    warnings: Array<{ code: string; message: string }>;
  }>;
};

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapGoalProfile(row: typeof goalProfiles.$inferSelect): GoalProfileRecord {
  return {
    id: row.id,
    userId: row.userId,
    goalType: row.goalType,
    targetCalories: row.targetCalories,
    proteinTargetGrams: row.proteinTargetGrams ? Number(row.proteinTargetGrams) : null,
    carbohydrateTargetGrams: row.carbohydrateTargetGrams
      ? Number(row.carbohydrateTargetGrams)
      : null,
    fatTargetGrams: row.fatTargetGrams ? Number(row.fatTargetGrams) : null,
    activityLevel: row.activityLevel,
    pace: row.pace,
    awarenessMode: row.awarenessMode,
    gentleMode: row.gentleMode,
    calorieDisplayMode: row.calorieDisplayMode,
    weightKg: row.weightKg ? Number(row.weightKg) : null,
    safetyWarningsAcknowledged: row.safetyWarningsAcknowledged,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function mapUser(row: typeof users.$inferSelect): UserRecord {
  return {
    id: row.id,
    authUserId: row.authUserId,
    email: row.email,
    displayName: row.displayName,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export function createDrizzleProfileStore(db: Db): ProfileStore {
  return {
    async ensureUserForAuth(authUser) {
      const existing = await db.query.users.findFirst({
        where: eq(users.authUserId, authUser.id),
      });
      if (existing) {
        return mapUser(existing);
      }

      const byEmail = await db.query.users.findFirst({
        where: eq(users.email, authUser.email),
      });
      if (byEmail) {
        const [updated] = await db
          .update(users)
          .set({ authUserId: authUser.id, updatedAt: new Date() })
          .where(eq(users.id, byEmail.id))
          .returning();
        return mapUser(updated!);
      }

      const [created] = await db
        .insert(users)
        .values({
          authUserId: authUser.id,
          email: authUser.email,
          displayName: authUser.name,
        })
        .returning();
      return mapUser(created!);
    },

    async getUserByAuthId(authUserId) {
      const row = await db.query.users.findFirst({
        where: eq(users.authUserId, authUserId),
      });
      return row ? mapUser(row) : null;
    },

    async getGoalProfile(userId) {
      const row = await db.query.goalProfiles.findFirst({
        where: eq(goalProfiles.userId, userId),
      });
      return row ? mapGoalProfile(row) : null;
    },

    async saveGoalProfile(userId, input) {
      const validation = validateOnboardingGoalInput(input);
      if (!validation.ok || !validation.parsed) {
        return {
          ok: false as const,
          status: 422 as const,
          errors: validation.safety.errors.map((error) => ({
            code: error.code,
            message: error.message,
          })),
          warnings: validation.safety.warnings.map((warning) => ({
            code: warning.code,
            message: warning.message,
          })),
        };
      }

      const data = validation.parsed;
      const targetCalories =
        data.targetCalories ?? validation.safety.recommendedCalories ?? undefined;

      const existing = await db.query.goalProfiles.findFirst({
        where: eq(goalProfiles.userId, userId),
      });

      const values = {
        goalType: data.goalType,
        targetCalories: targetCalories ?? null,
        proteinTargetGrams: data.proteinTargetGrams?.toString() ?? null,
        carbohydrateTargetGrams: data.carbohydrateTargetGrams?.toString() ?? null,
        fatTargetGrams: data.fatTargetGrams?.toString() ?? null,
        activityLevel: data.activityLevel,
        pace: data.pace ?? null,
        awarenessMode: data.awarenessMode || data.goalType === "awareness",
        gentleMode: data.gentleMode,
        calorieDisplayMode: data.calorieDisplayMode,
        weightKg: data.weightKg.toString(),
        safetyWarningsAcknowledged: data.safetyWarningsAcknowledged,
        updatedAt: new Date(),
      };

      const row = existing
        ? (
            await db
              .update(goalProfiles)
              .set(values)
              .where(eq(goalProfiles.id, existing.id))
              .returning()
          )[0]
        : (
            await db
              .insert(goalProfiles)
              .values({ userId, ...values })
              .returning()
          )[0];

      return { ok: true as const, profile: mapGoalProfile(row!) };
    },
  };
}

export function createMemoryProfileStore(): ProfileStore {
  const usersByAuthId = new Map<string, UserRecord>();
  const usersById = new Map<string, UserRecord>();
  const profilesByUserId = new Map<string, GoalProfileRecord>();

  return {
    async ensureUserForAuth(authUser) {
      const existing = usersByAuthId.get(authUser.id);
      if (existing) {
        return existing;
      }

      const id = crypto.randomUUID();
      const user: UserRecord = {
        id,
        authUserId: authUser.id,
        email: authUser.email,
        displayName: authUser.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      usersByAuthId.set(authUser.id, user);
      usersById.set(id, user);
      return user;
    },

    async getUserByAuthId(authUserId) {
      return usersByAuthId.get(authUserId) ?? null;
    },

    async getGoalProfile(userId) {
      return profilesByUserId.get(userId) ?? null;
    },

    async saveGoalProfile(userId, input) {
      const validation = validateOnboardingGoalInput(input);
      if (!validation.ok || !validation.parsed) {
        return {
          ok: false as const,
          status: 422 as const,
          errors: validation.safety.errors.map((error) => ({
            code: error.code,
            message: error.message,
          })),
          warnings: validation.safety.warnings.map((warning) => ({
            code: warning.code,
            message: warning.message,
          })),
        };
      }

      const data = validation.parsed;
      const now = new Date().toISOString();
      const existing = profilesByUserId.get(userId);
      const profile: GoalProfileRecord = {
        id: existing?.id ?? crypto.randomUUID(),
        userId,
        goalType: data.goalType,
        targetCalories: data.targetCalories ?? validation.safety.recommendedCalories,
        proteinTargetGrams: data.proteinTargetGrams ?? null,
        carbohydrateTargetGrams: data.carbohydrateTargetGrams ?? null,
        fatTargetGrams: data.fatTargetGrams ?? null,
        activityLevel: data.activityLevel,
        pace: data.pace ?? null,
        awarenessMode: data.awarenessMode || data.goalType === "awareness",
        gentleMode: data.gentleMode,
        calorieDisplayMode: data.calorieDisplayMode,
        weightKg: data.weightKg,
        safetyWarningsAcknowledged: data.safetyWarningsAcknowledged,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      profilesByUserId.set(userId, profile);
      return { ok: true as const, profile };
    },
  };
}

export function createProfileStoreFromEnv(): ProfileStore {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return createMemoryProfileStore();
  }
  return createDrizzleProfileStore(createDb(connectionString));
}
