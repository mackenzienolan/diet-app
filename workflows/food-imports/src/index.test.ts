import { describe, expect, test } from "bun:test";
import { runFoodImportsWorkflow } from "./index";

describe("@diet-app/workflow-food-imports", () => {
  test("runs mock food import workflow", async () => {
    const result = await runFoodImportsWorkflow({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      requestId: "660e8400-e29b-41d4-a716-446655440004",
      batchSize: 10,
    });
    expect(result.imported).toBe(10);
  });
});
