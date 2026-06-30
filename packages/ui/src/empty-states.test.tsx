import { describe, expect, test } from "bun:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import {
  AiScansUnavailableEmptyState,
  NoFoodsLoggedTodayEmptyState,
  NoRecentFoodsEmptyState,
  OfflineChangesSavedEmptyState,
  SyncFailedDiaryAvailableEmptyState,
} from "./empty-states";

function findText(tree: TestRenderer.ReactTestRenderer, text: string): boolean {
  return JSON.stringify(tree.toJSON()).includes(text);
}

describe("empty states", () => {
  test("NoFoodsLoggedTodayEmptyState", () => {
    const tree = TestRenderer.create(<NoFoodsLoggedTodayEmptyState />);
    expect(findText(tree, "Nothing logged yet today")).toBe(true);
    expect(findText(tree, "no rush")).toBe(true);
  });

  test("NoRecentFoodsEmptyState", () => {
    const tree = TestRenderer.create(<NoRecentFoodsEmptyState />);
    expect(findText(tree, "No recent foods")).toBe(true);
  });

  test("OfflineChangesSavedEmptyState", () => {
    const tree = TestRenderer.create(<OfflineChangesSavedEmptyState />);
    expect(findText(tree, "Saved on this device")).toBe(true);
  });

  test("SyncFailedDiaryAvailableEmptyState", () => {
    const tree = TestRenderer.create(<SyncFailedDiaryAvailableEmptyState />);
    expect(findText(tree, "Sync is taking a break")).toBe(true);
    expect(findText(tree, "diary is still here")).toBe(true);
  });

  test("AiScansUnavailableEmptyState network", () => {
    const tree = TestRenderer.create(<AiScansUnavailableEmptyState reason="network" />);
    expect(findText(tree, "AI scans unavailable")).toBe(true);
    expect(findText(tree, "log food manually")).toBe(true);
  });

  test("AiScansUnavailableEmptyState limit", () => {
    const tree = TestRenderer.create(<AiScansUnavailableEmptyState reason="limit" />);
    expect(findText(tree, "scan limit")).toBe(true);
  });
});
