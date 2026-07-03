import { useEffect, useState } from "react";
import { View } from "react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import type { FoodSearchResponse, FoodSearchResult } from "@diet-app/api-client";
import { AnalyticsEvents, trackFoodLogEvent } from "@diet-app/analytics";
import { Button, ConfidenceBadge, Input, SourceBadge, Text } from "@diet-app/ui";
import type { ConfidenceLabel, FoodSourceType, MealGroup } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { useDebouncedValue } from "../../lib/use-debounced-search";
import { ScreenShell } from "../../components/ScreenShell";
import { localDateString } from "../../lib/food-log-helpers";

function FoodResultRow({
  item,
  onSelect,
}: {
  item: FoodSearchResult;
  onSelect: (food: FoodSearchResult) => void;
}) {
  return (
    <View accessibilityRole="button" style={{ gap: 8, paddingVertical: 12 }}>
      <Button
        label={`${item.name}${item.brand ? ` · ${item.brand}` : ""}`}
        variant="ghost"
        onPress={() => onSelect(item)}
      />
      <Text variant="caption">
        {item.servingSummary} · {Math.round(item.macros.calories)} cal
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <SourceBadge sourceType={item.sourceType as FoodSourceType} />
        <ConfidenceBadge confidence={item.confidence as ConfidenceLabel} />
      </View>
    </View>
  );
}

export default function AddFoodScreen() {
  const params = useLocalSearchParams<{ mealGroup?: string; date?: string }>();
  const mealGroup = (params.mealGroup ?? "snack") as MealGroup;
  const date = params.date ?? localDateString();

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 350);
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setResults([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    trackFoodLogEvent(AnalyticsEvents.FOOD_LOG_STARTED, { sourceType: "search" });

    apiClient
      .searchFoods(debouncedQuery.trim())
      .then((response: FoodSearchResponse) => {
        if (!cancelled) {
          setResults(response.results);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResults([]);
          setError("Search is unavailable right now.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  function selectFood(food: FoodSearchResult) {
    router.push({
      pathname: "/(app)/log-food",
      params: {
        foodJson: JSON.stringify(food),
        source: "search",
        mealGroup,
        date,
      },
    });
  }

  return (
    <ScreenShell>
      <Text variant="title">Add food</Text>
      <Input
        label="Search"
        placeholder="e.g. oatmeal, banana"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {loading ? <Text variant="caption">Searching…</Text> : null}
      {error ? <Text variant="caption">{error}</Text> : null}
      {results.map((item) => (
        <FoodResultRow key={item.id} item={item} onSelect={selectFood} />
      ))}
      <Link href={{ pathname: "/(app)/scan", params: { mealGroup, date } }} asChild>
        <Button label="Scan barcode" variant="outline" />
      </Link>
      <Link href="/(app)/diary" asChild>
        <Button label="Back to diary" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
