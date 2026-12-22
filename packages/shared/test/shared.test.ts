import { describe, expect, it } from "vitest";
import {
  ACCESSIBLE_UI_TOKENS,
  BRAND_PRIMITIVES,
  CANONICAL_ROLES,
  DOMAIN_MODULES,
  WORKSPACES,
  assertAccessibleLightTextColor,
  assertSyntheticOnlyEnvironment,
  assertValidBrandName,
  formatNairaFromKobo,
  generateUuidV7,
  isValidUuid
} from "../src/index.js";

describe("@ap-care/shared invariants", () => {
  it("preserves exact 5 workspaces, 12 modules, and 13 canonical roles", () => {
    expect(WORKSPACES).toHaveLength(5);
    expect(DOMAIN_MODULES).toHaveLength(12);
    expect(CANONICAL_ROLES).toHaveLength(13);
  });

  it("preserves untouched SRC-002 hex codes and enforces DEC-008 light-surface contrast guard", () => {
    expect(BRAND_PRIMITIVES.deepIndigo).toBe("#3B3E95");
    expect(BRAND_PRIMITIVES.turquoiseTeal).toBe("#54C1C9");
    expect(BRAND_PRIMITIVES.mutedLavender).toBe("#7A6FB8");
    expect(BRAND_PRIMITIVES.darkIndigo).toBe("#272968");
    expect(BRAND_PRIMITIVES.charcoal).toBe("#333333");
    expect(BRAND_PRIMITIVES.softOffWhite).toBe("#F4F7FB");

    expect(() => assertAccessibleLightTextColor("#54C1C9")).toThrow(/WCAG 2.2 AA/);
    expect(() => assertAccessibleLightTextColor("#7a6fb8")).toThrow(/WCAG 2.2 AA/);
    expect(() =>
      assertAccessibleLightTextColor(ACCESSIBLE_UI_TOKENS.tealTextLightSurface)
    ).not.toThrow();
  });

  it("generates valid RFC 9562 UUIDv7 values", () => {
    const id = generateUuidV7();
    expect(isValidUuid(id)).toBe(true);
    expect(id[14]).toBe("7");
  });

  it("formats NGN kobo without float precision bugs", () => {
    expect(formatNairaFromKobo(0n)).toBe("₦0.00");
    expect(formatNairaFromKobo(2000000n)).toBe("₦20,000.00");
    expect(formatNairaFromKobo(105n)).toBe("₦1.05");
  });

  it("aborts synthetic seeders in production and rejects standalone APC brand name", () => {
    expect(() => assertSyntheticOnlyEnvironment("production", "development")).toThrow(/SAFETY ABORT/);
    expect(() => assertSyntheticOnlyEnvironment("development", "production")).toThrow(/SAFETY ABORT/);
    expect(() => assertSyntheticOnlyEnvironment("staging", "test")).not.toThrow();
    expect(() => assertValidBrandName("APC")).toThrow(/DEC-001/);
    expect(assertValidBrandName("AP Care")).toBe("AP Care");
  });
});
