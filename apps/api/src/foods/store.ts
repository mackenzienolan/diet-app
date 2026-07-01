import { and, eq, isNull, sql } from "drizzle-orm";
import { createDb, foodItems, foodServingUnits } from "@diet-app/db";
import {
  createPrivateFoodInputSchema,
  foodServingUnitId,
  normalizeBarcode,
  normalizeSearchName,
} from "@diet-app/domain";
import { getSourceLabel } from "@diet-app/domain";
import { createDrizzleFoodUpsertStore } from "@diet-app/service-food-imports";
import type { ImportableFoodRecord } from "@diet-app/service-food-imports";
import { rankSearchResults, toSearchResult } from "./search-ranking";
import type { FoodSearchResult, FoodStore } from "./types";

export type Db = ReturnType<typeof createDb>;

function mapRowToSearchResult(row: typeof foodItems.$inferSelect): FoodSearchResult {
  const trust = row.trustMetadata;
  const nutrition = row.defaultNutrition;
  const sourceType = trust.sourceType as FoodSearchResult["sourceType"];
  const label = getSourceLabel(sourceType);

  return {
    id: row.id,
    name: row.name,
    brand: row.brand ?? undefined,
    barcode: row.barcode ?? undefined,
    sourceType,
    confidence: trust.confidence as FoodSearchResult["confidence"],
    verificationLevel: trust.verificationLevel,
    sourceLabel: label.displayLabel,
    sourceHelpText: label.helpText,
    servingSummary: `${nutrition.servingQuantity} ${nutrition.servingUnit.name}`,
    macros: nutrition.macros,
  };
}

export function createMemoryFoodStore(): FoodStore & {
  seedPublicFood: (record: ImportableFoodRecord) => Promise<FoodSearchResult>;
} {
  const publicFoods = new Map<string, { record: ImportableFoodRecord; id: string }>();
  const privateFoods = new Map<string, { record: ImportableFoodRecord; id: string; userId: string }>();

  return {
    async seedPublicFood(record) {
      const id = crypto.randomUUID();
      publicFoods.set(`${record.sourceType}:${record.sourceExternalId}`, { record, id });
      if (record.barcode) {
        publicFoods.set(`barcode:${record.barcode}`, { record, id });
      }
      return toSearchResult(record, id);
    },

    async searchPublicFoods(query, limit) {
      const items = [...publicFoods.values()]
        .filter((entry, index, all) => all.findIndex((e) => e.id === entry.id) === index)
        .map(({ record, id }) => toSearchResult(record, id));
      return rankSearchResults(query, items).slice(0, limit);
    },

    async findPublicFoodByBarcode(barcode) {
      const hit = publicFoods.get(`barcode:${barcode}`);
      return hit ? toSearchResult(hit.record, hit.id) : null;
    },

    async upsertPublicFoodFromImport(record) {
      const key = `${record.sourceType}:${record.sourceExternalId}`;
      const existing = publicFoods.get(key);
      const id = existing?.id ?? crypto.randomUUID();
      publicFoods.set(key, { record, id });
      if (record.barcode) {
        publicFoods.set(`barcode:${record.barcode}`, { record, id });
      }
      return toSearchResult(record, id);
    },

    async createPrivateFood(userId, input) {
      const parsed = createPrivateFoodInputSchema.parse(input);
      const barcode = parsed.barcode ? normalizeBarcode(parsed.barcode) : undefined;
      const servingUnitId = foodServingUnitId(crypto.randomUUID());
      const record: ImportableFoodRecord = {
        name: parsed.name,
        brand: parsed.brand,
        barcode: barcode ?? undefined,
        sourceType: "user_private",
        sourceExternalId: crypto.randomUUID(),
        confidence: "medium",
        verificationLevel: "user_private",
        searchable: false,
        defaultNutrition: {
          servingQuantity: parsed.servingQuantity,
          servingUnit: {
            id: servingUnitId,
            name: parsed.servingUnitName,
            gramsMultiplier: parsed.gramsMultiplier,
          },
          macros: parsed.macros,
        },
      };
      const id = crypto.randomUUID();
      privateFoods.set(id, { record, id, userId });
      return toSearchResult(record, id);
    },
  };
}

export function createDrizzleFoodStore(db: Db): FoodStore {
  const upsertStore = createDrizzleFoodUpsertStore(db);

  return {
    async searchPublicFoods(query, limit) {
      const normalized = normalizeSearchName(query);
      const rows = await db
        .select()
        .from(foodItems)
        .where(
          and(
            eq(foodItems.searchable, true),
            isNull(foodItems.userId),
            sql`${foodItems.searchNameNormalized} % ${normalized}`,
          ),
        )
        .limit(Math.min(limit * 3, 150));

      const results = rows.map(mapRowToSearchResult);
      return rankSearchResults(query, results).slice(0, limit);
    },

    async findPublicFoodByBarcode(barcode) {
      const row = await db.query.foodItems.findFirst({
        where: and(
          eq(foodItems.barcode, barcode),
          eq(foodItems.searchable, true),
          isNull(foodItems.userId),
        ),
      });
      return row ? mapRowToSearchResult(row) : null;
    },

    async upsertPublicFoodFromImport(record) {
      await upsertStore.upsertPublicFood(record);
      const existing = await upsertStore.findBySourceExternalId(record.sourceType, record.sourceExternalId);
      const row = await db.query.foodItems.findFirst({
        where: eq(foodItems.id, existing!.id),
      });
      return mapRowToSearchResult(row!);
    },

    async createPrivateFood(userId, input) {
      const parsed = createPrivateFoodInputSchema.parse(input);
      const barcode = parsed.barcode ? normalizeBarcode(parsed.barcode) : undefined;
      const servingUnitId = foodServingUnitId(crypto.randomUUID());
      const now = new Date();

      const [created] = await db
        .insert(foodItems)
        .values({
          userId,
          name: parsed.name,
          brand: parsed.brand ?? null,
          barcode: barcode ?? null,
          sourceType: "user_private",
          sourceExternalId: null,
          searchNameNormalized: normalizeSearchName(parsed.name, parsed.brand),
          searchable: false,
          defaultNutrition: {
            servingQuantity: parsed.servingQuantity,
            servingUnit: {
              id: servingUnitId,
              name: parsed.servingUnitName,
              gramsMultiplier: parsed.gramsMultiplier,
            },
            macros: parsed.macros,
            capturedAt: now.toISOString(),
            foodName: parsed.name,
            brand: parsed.brand,
          },
          trustMetadata: {
            sourceType: "user_private",
            importedAt: now.toISOString(),
            confidence: "medium",
            verificationLevel: "user_private",
          },
        })
        .returning();

      await db.insert(foodServingUnits).values({
        foodItemId: created!.id,
        name: parsed.servingUnitName,
        gramsMultiplier: parsed.gramsMultiplier?.toString(),
      });

      return mapRowToSearchResult(created!);
    },
  };
}

export type { FoodStore, FoodSearchResult } from "./types";

export function createFoodStoreFromEnv(): FoodStore {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return createMemoryFoodStore();
  }
  return createDrizzleFoodStore(createDb(connectionString));
}
