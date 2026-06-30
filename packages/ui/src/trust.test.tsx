import { describe, expect, test } from "bun:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { FOOD_SOURCE_LABELS } from "@diet-app/domain";
import { Badge } from "./components/Badge";
import {
  ConfidenceBadge,
  NutritionSummary,
  SourceBadge,
  SyncStatusBanner,
} from "./index";

function findText(tree: TestRenderer.ReactTestRenderer, text: string): boolean {
  const json = JSON.stringify(tree.toJSON());
  return json.includes(text);
}

describe("trust components", () => {
  test("SourceBadge includes domain source label", () => {
    const tree = TestRenderer.create(<SourceBadge sourceType="usda" />);
    expect(findText(tree, FOOD_SOURCE_LABELS.usda.displayLabel)).toBe(true);
  });

  test("SourceBadge accessibility includes source prefix", () => {
    const tree = TestRenderer.create(<SourceBadge sourceType="usda" />);
    const badge = tree.root.findByType(Badge);
    expect(badge.props.accessibilityLabel).toContain("Source:");
    expect(badge.props.accessibilityLabel).toContain("USDA");
  });

  test("ConfidenceBadge includes confidence label text", () => {
    const tree = TestRenderer.create(<ConfidenceBadge confidence="low" />);
    expect(findText(tree, "Low confidence")).toBe(true);
  });

  test("AI estimate source uses estimated in accessibility", () => {
    const tree = TestRenderer.create(<SourceBadge sourceType="ai_estimate" />);
    const badge = tree.root.findByType(Badge);
    expect(badge.props.accessibilityLabel).toContain("AI estimate");
  });

  test("NutritionSummary renders source and confidence badges", () => {
    const tree = TestRenderer.create(
      <NutritionSummary
        calories={320}
        proteinGrams={20}
        sourceType="open_food_facts"
        confidence="medium"
      />,
    );
    expect(findText(tree, FOOD_SOURCE_LABELS.open_food_facts.displayLabel)).toBe(true);
    expect(findText(tree, "Medium confidence")).toBe(true);
  });

  test("SyncStatusBanner renders neutral offline copy", () => {
    const tree = TestRenderer.create(<SyncStatusBanner status="offline" pendingCount={2} />);
    expect(findText(tree, "Offline")).toBe(true);
    expect(findText(tree, "2 changes waiting")).toBe(true);
  });
});
