import { describe, expect, test } from "bun:test";
import { runDeleteAccountWorkflow } from "./index";

describe("@diet-app/workflow-delete-account", () => {
  test("schedules mock account deletion", async () => {
    const result = await runDeleteAccountWorkflow({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      requestId: "660e8400-e29b-41d4-a716-446655440003",
    });
    expect(result.status).toBe("scheduled");
  });
});
