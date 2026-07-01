import { useEffect, useState } from "react";
import { View } from "react-native";
import { Link } from "expo-router";
import type { FoodSearchResponse, FoodSearchResult } from "@diet-app/api-client";
import { Button, ConfidenceBadge, Input, SourceBadge, Text } from "@diet-app/ui";
import type { ConfidenceLabel, FoodSourceType } from "@diet-app/domain";
import { apiClient } from "../../lib/api-client";
import { useDebouncedValue } from "../../lib/use-debounced-search";
import { ScreenShell } from "../../components/ScreenShell";

function FoodResultRow({ item }: { item: FoodSearchResult }) {
  return (
    <View accessibilityRole="button" style={{ gap: 8, paddingVertical: 12 }}>
      <Text variant="body">{item.name}</Text>
      {item.brand ? <Text variant="caption">{item.brand}</Text> : null}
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
        <FoodResultRow key={item.id} item={item} />
      ))}
      <Link href="/(app)/scan" asChild>
        <Button label="Scan barcode" variant="outline" />
      </Link>
      <Link href="/(app)/diary" asChild>
        <Button label="Back to diary" variant="ghost" />
      </Link>
    </ScreenShell>
  );
}
