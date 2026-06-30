import { describe, expect, test } from "bun:test";
import { runAiScanWorkflow } from "./index";

describe("@diet-app/workflow-ai-scan", () => {
  test("runs mock ai scan workflow", async () => {
    const result = await runAiScanWorkflow({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      requestId: "660e8400-e29b-41d4-a716-446655440001",
      imageUrl: "https://example.com/meal.jpg",
    });
    expect(result.result.items.length).toBeGreaterThan(0);
  });
});
