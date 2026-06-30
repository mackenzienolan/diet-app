import { describe, expect, test } from "bun:test";
import { getWebAppName } from "../lib/app";

describe("@diet-app/web", () => {
  test("exports app name helper", () => {
    expect(getWebAppName()).toBe("Diet App Web");
  });
});
