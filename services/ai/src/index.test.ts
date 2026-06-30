import { describe, expect, test } from "bun:test";
import { runAiScan } from "./index";

describe("@diet-app/service-ai", () => {
  test("returns mock scan result", async () => {
    const result = await runAiScan({ imageUrl: "https://example.com/food.jpg", userId: "u1" });
    expect(result.items.length).toBeGreaterThan(0);
  });
});
