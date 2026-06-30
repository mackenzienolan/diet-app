import { describe, expect, test } from "bun:test";
import { assertAllTokensExist, REQUIRED_TOKEN_PATHS, tokens, UI_VERSION } from "./index";

describe("design tokens", () => {
  test("every semantic token exists", () => {
    expect(() => assertAllTokensExist()).not.toThrow();
    expect(REQUIRED_TOKEN_PATHS.length).toBeGreaterThan(30);
  });

  test("surface tokens are defined", () => {
    expect(tokens.colors.surface.app).toBeTruthy();
    expect(tokens.colors.surface.card).toBeTruthy();
    expect(tokens.colors.surface.cardElevated).toBeTruthy();
    expect(tokens.colors.surface.muted).toBeTruthy();
  });

  test("text tokens are defined", () => {
    expect(tokens.colors.text.primary).toBeTruthy();
    expect(tokens.colors.text.secondary).toBeTruthy();
    expect(tokens.colors.text.muted).toBeTruthy();
    expect(tokens.colors.text.inverse).toBeTruthy();
  });

  test("brand tokens are defined", () => {
    expect(tokens.colors.brand.primary).toBeTruthy();
    expect(tokens.colors.brand.primaryPressed).toBeTruthy();
    expect(tokens.colors.brand.primaryDisabled).toBeTruthy();
  });

  test("trust tokens are defined", () => {
    expect(tokens.colors.trust.verified).toBeTruthy();
    expect(tokens.colors.trust.estimated).toBeTruthy();
    expect(tokens.colors.trust.private).toBeTruthy();
    expect(tokens.colors.trust.warning).toBeTruthy();
    expect(tokens.colors.trust.lowConfidence).toBeTruthy();
  });

  test("safety tokens are defined", () => {
    expect(tokens.colors.safety.safe).toBeTruthy();
    expect(tokens.colors.safety.caution).toBeTruthy();
    expect(tokens.colors.safety.danger).toBeTruthy();
  });

  test("radius spacing typography tokens are defined", () => {
    expect(tokens.radius.sm).toBeGreaterThan(0);
    expect(tokens.spacing.lg).toBeGreaterThan(0);
    expect(tokens.typography.fontSize.base).toBeGreaterThan(0);
  });

  test("exports version", () => {
    expect(UI_VERSION).toBe("0.1.0");
  });
});
