import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import type { AiDetectedFoodDraft, AiScanRecord } from "@diet-app/domain";
import { Button, Input, NutritionSummary, Text } from "@diet-app/ui";
import type { ConfidenceLabel } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import {
  confirmAiScan,
  createAiScan,
  pollAiScanUntilDone,
  rejectAiScan,
} from "../../lib/ai-scan-api";
import {
  buildNutritionSnapshotFromDraft,
  buildTrustMetadataFromDraft,
  confidenceWarning,
  defaultMealGroupFromParams,
  formatEstimatedCalories,
  removeDraftItem,
  updateDraftQuantity,
} from "../../lib/ai-scan-helpers";
import {
  localDateString,
  mealGroupLabel,
} from "../../lib/food-log-helpers";
import { afterDiaryMutation, ensureDiaryRuntime } from "../../lib/diary-runtime";
import { ScreenShell } from "../../components/ScreenShell";

type ScanPhase = "idle" | "uploading" | "processing" | "draft" | "failed";

export default function PhotoScanScreen() {
  const params = useLocalSearchParams<{ mealGroup?: string; date?: string }>();
  const mealGroup = defaultMealGroupFromParams(params.mealGroup);
  const date = params.date ?? localDateString();

  const [phase, setPhase] = useState<ScanPhase>("idle");
  const [scan, setScan] = useState<AiScanRecord | null>(null);
  const [draftItems, setDraftItems] = useState<AiDetectedFoodDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function startSamplePhotoScan() {
    setPhase("uploading");
    setError(null);
    try {
      const created = await createAiScan({
        contentType: "image/jpeg",
        byteSize: 2048,
        mealGroup,
        localDate: date,
      });
      setScan(created.scan);
      setPhase("processing");
      const completed = await pollAiScanUntilDone(created.scan.id);
      setScan(completed);
      if (completed.status === "failed") {
        setPhase("failed");
        setError(completed.errorMessage ?? "Scan failed");
        return;
      }
      setDraftItems(completed.detectedDraftItems);
      setPhase("draft");
    } catch (scanError) {
      setPhase("failed");
      setError(scanError instanceof Error ? scanError.message : "Scan failed");
    }
  }

  async function saveConfirmedEntries() {
    if (!scan || draftItems.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const profile = await apiClient.getMe();
      const runtime = await ensureDiaryRuntime(profile.user.id);
      const entryIds: string[] = [];

      for (const item of draftItems) {
        const snapshot = buildNutritionSnapshotFromDraft(item, item.estimatedQuantity);
        const entry = await runtime.repo.createFoodLogEntry({
          userId: profile.user.id,
          localDate: date,
          mealGroup,
          source: "ai_estimate",
          foodItemId: item.matchedFoodItemId,
          quantity: item.estimatedQuantity,
          servingUnitId: snapshot.servingUnit.id,
          nutritionSnapshot: snapshot,
          trustMetadata: buildTrustMetadataFromDraft(item, scan.id),
        });
        entryIds.push(entry.id);
      }

      await afterDiaryMutation(profile.user.id);
      await confirmAiScan(scan.id, {
        items: draftItems,
        mealGroup,
        localDate: date,
        finalLogEntryIds: entryIds,
      });
      router.replace({ pathname: "/(app)/diary", params: { date } });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save entries");
    } finally {
      setSaving(false);
    }
  }

  async function rejectDraft() {
    if (!scan) return;
    await rejectAiScan(scan.id, "User rejected draft");
    router.back();
  }

  return (
    <ScreenShell>
      <Text variant="title">Photo log</Text>
      <Text variant="body">
        Snap a meal photo for estimated nutrition. Values stay editable and are never saved
        automatically.
      </Text>

      {phase === "idle" ? (
        <Button label="Use sample meal photo" onPress={startSamplePhotoScan} />
      ) : null}

      {phase === "uploading" || phase === "processing" ? (
        <Text variant="body">
          {phase === "uploading" ? "Uploading photo…" : "Analyzing your meal…"}
        </Text>
      ) : null}

      {phase === "failed" ? (
        <View style={{ gap: 8 }}>
          <Text variant="caption">{error}</Text>
          <Button label="Try again" variant="outline" onPress={() => setPhase("idle")} />
        </View>
      ) : null}

      {phase === "draft" ? (
        <View style={{ gap: 16 }}>
          <Text variant="body">Review estimated items for {mealGroupLabel(mealGroup)}</Text>
          {draftItems.map((item, index) => {
            const warning = confidenceWarning(item);
            const preview = buildNutritionSnapshotFromDraft(item, item.estimatedQuantity);
            return (
              <View key={`${item.name}-${index}`} style={{ gap: 8 }}>
                <Text variant="body">{item.name}</Text>
                <Text variant="caption">{formatEstimatedCalories(item)}</Text>
                {warning ? <Text variant="caption">{warning}</Text> : null}
                <Input
                  label="Estimated quantity"
                  value={String(item.estimatedQuantity)}
                  onChangeText={(value) => {
                    const qty = Number(value);
                    if (!Number.isFinite(qty) || qty <= 0) return;
                    setDraftItems(updateDraftQuantity(draftItems, index, qty));
                  }}
                  keyboardType="decimal-pad"
                />
                <NutritionSummary
                  calories={preview.macros.calories}
                  proteinGrams={preview.macros.proteinGrams}
                  carbsGrams={preview.macros.carbohydrateGrams}
                  fatGrams={preview.macros.fatGrams}
                  sourceType="ai_estimate"
                  confidence={item.confidence as ConfidenceLabel}
                />
                <Button
                  label="Remove item"
                  variant="ghost"
                  onPress={() => setDraftItems(removeDraftItem(draftItems, index))}
                />
              </View>
            );
          })}
          <Button
            label={saving ? "Saving…" : "Save confirmed entries"}
            onPress={saveConfirmedEntries}
            disabled={saving || draftItems.length === 0}
          />
          <Button label="Reject scan" variant="outline" onPress={rejectDraft} />
        </View>
      ) : null}

      {error && phase !== "failed" ? <Text variant="caption">{error}</Text> : null}
    </ScreenShell>
  );
}
