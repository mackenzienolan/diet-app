import { describe, expect, test } from "bun:test";
import { runExportDataWorkflow } from "./index";

describe("@diet-app/workflow-export-data", () => {
  test("runs mock export workflow", async () => {
    const result = await runExportDataWorkflow({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      requestId: "660e8400-e29b-41d4-a716-446655440002",
      email: "user@example.com",
    });
    expect(result.exportUrl).toContain("exports");
  });
});
