import { describe, expect, test } from "bun:test";
import { useDebouncedValue } from "./use-debounced-search";

describe("useDebouncedValue", () => {
  test("module exports debounce hook", () => {
    expect(typeof useDebouncedValue).toBe("function");
  });
});
