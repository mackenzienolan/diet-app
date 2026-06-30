import { describe, expect, test } from "bun:test";
import { Button, tokens, UI_VERSION } from "./index";

describe("@diet-app/ui", () => {
  test("exports design tokens", () => {
    expect(tokens.colors.primary).toContain("hsl");
  });

  test("creates button descriptor", () => {
    const button = Button({ label: "Save" });
    expect(button.props.label).toBe("Save");
  });

  test("exports version", () => {
    expect(UI_VERSION).toBe("0.0.0");
  });
});
