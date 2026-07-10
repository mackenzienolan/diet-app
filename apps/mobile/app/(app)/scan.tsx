import { useEffect, useState } from "react";
import { View } from "react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import type { FoodSearchResult } from "@diet-app/api-client";
import { AnalyticsEvents, trackEvent } from "@diet-app/analytics";
import {
  Button,
  Input,
  NutritionSummary,
  Text,
} from "@diet-app/ui";
import type { ConfidenceLabel, FoodSourceType } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { fetchFeatureFlags, getCachedFeatureFlags } from "../../lib/feature-flags";
import { ScreenShell } from "../../components/ScreenShell";

export default function ScanScreen() {
  const params = useLocalSearchParams<{ mealGroup?: string; date?: string }>();
  const [barcode, setBarcode] = useState("");
  const [result, setResult] = useState<FoodSearchResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(getCachedFeatureFlags().aiPhotoLoggingEnabled);

  useEffect(() => {
    void fetchFeatureFlags().then((flags) => setAiEnabled(flags.aiPhotoLoggingEnabled));
  }, []);

  async function lookupBarcode() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setResult(null);

    try {
      const response = await apiClient.lookupBarcode(barcode.trim());
      if (response.status === "found") {
        setResult(response.food);
        trackEvent(AnalyticsEvents.BARCODE_LOOKUP_SUCCEEDED, { sourceType: "open_food_facts" });
      } else if (response.status === "not_found") {
        setNotFound(true);
        trackEvent(AnalyticsEvents.BARCODE_LOOKUP_NOT_FOUND, { sourceType: "open_food_facts" });
      } else {
        setError("That barcode does not look valid.");
      }
    } catch {
      setError("Barcode lookup failed. Try again or add a private food.");
    } finally {
      setLoading(false);
    }
  }

  function useFood() {
    if (!result) return;
    router.push({
      pathname: "/(app)/log-food",
      params: {
        foodJson: JSON.stringify(result),
        source: "barcode",
        mealGroup: params.mealGroup ?? "snack",
        date: params.date,
      },
    });
  }

  return (
    <ScreenShell>
      <Text variant="title">Scan food</Text>
      {aiEnabled ? (
        <Link href="/(app)/photo-scan" asChild>
          <Button label="Photo log (AI estimate)" variant="outline" />
        </Link>
      ) : (
        <Text variant="caption">AI photo logging is currently unavailable.</Text>
      )}
      <Text variant="body">
        Enter a barcode to look up crowdsourced product data.
      </Text>
      <Input
        label="Barcode"
        placeholder="e.g. 3017620422003"
        value={barcode}
        onChangeText={setBarcode}
        keyboardType="number-pad"
      />
      <Button label={loading ? "Looking up…" : "Look up barcode"} onPress={lookupBarcode} disabled={loading} />

      {result ? (
        <View style={{ gap: 12 }}>
          <Text variant="body">{result.name}</Text>
          {result.brand ? <Text variant="caption">{result.brand}</Text> : null}
          <NutritionSummary
            calories={result.macros.calories}
            proteinGrams={result.macros.proteinGrams}
            carbsGrams={result.macros.carbohydrateGrams}
            fatGrams={result.macros.fatGrams}
            sourceType={result.sourceType as FoodSourceType}
            confidence={result.confidence as ConfidenceLabel}
          />
          <Button label="Use this food" variant="outline" onPress={useFood} />
        </View>
      ) : null}

      {notFound ? (
        <View style={{ gap: 8 }}>
          <Text variant="body">No public match for this barcode.</Text>
          <Link
            href={{
              pathname: "/(app)/add-food",
              params: { privateBarcode: barcode.trim() },
            }}
            asChild
          >
            <Button label="Create private food" variant="outline" />
          </Link>
        </View>
      ) : null}

      {error ? <Text variant="caption">{error}</Text> : null}

      <Link href="/(app)/add-food" asChild>
        <Button label="Search instead" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
