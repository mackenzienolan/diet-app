import { describe, expect, test } from "bun:test";
import { CONFIG_VERSION, getPackageName } from "./index";

describe("@diet-app/config", () => {
  test("exports version constant", () => {
    expect(CONFIG_VERSION).toBe("0.0.0");
  });

  test("exports package name helper", () => {
    expect(getPackageName()).toBe("@diet-app/config");
  });
});
