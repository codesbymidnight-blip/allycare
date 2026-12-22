/**
 * AP Care Design Tokens (SRC-002 untouched brand hexes + APPROVED DEC-008 extensions).
 * WCAG 2.2 AA contrast verified:
 *  - #54C1C9 on #FFFFFF = 2.13:1 (FAIL light text) / on #272968 = 6.14:1 (PASS)
 *  - #1D6F77 on #FFFFFF = 5.85:1 (PASS AA normal text)
 *  - #5E5399 on #FFFFFF = 6.62:1 (PASS AA normal text)
 *  - #6B3FA0 on #F5F0FA = 6.59:1 (PASS AA — calm non-punitive presumptive positive)
 */
export const BRAND_PRIMITIVES = {
  deepIndigo: "#3B3E95",
  turquoiseTeal: "#54C1C9",
  mutedLavender: "#7A6FB8",
  darkIndigo: "#272968",
  charcoal: "#333333",
  softOffWhite: "#F4F7FB",
  white: "#FFFFFF"
} as const;

export const ACCESSIBLE_UI_TOKENS = {
  tealTextLightSurface: "#1D6F77",
  lavenderTextLightSurface: "#5E5399",
  presumptivePositiveText: "#6B3FA0",
  presumptivePositiveBg: "#F5F0FA",
  presumptivePositiveBorder: "#7A6FB8",
  syntheticBannerBg: "#FDE68A",
  syntheticBannerText: "#272968"
} as const;

export const PROHIBITED_LIGHT_SURFACE_TEXT_HEXES = new Set<string>([
  BRAND_PRIMITIVES.turquoiseTeal.toUpperCase(),
  BRAND_PRIMITIVES.mutedLavender.toUpperCase()
]);

export function assertAccessibleLightTextColor(hex: string): void {
  const normalized = hex.trim().toUpperCase();
  if (PROHIBITED_LIGHT_SURFACE_TEXT_HEXES.has(normalized)) {
    throw new Error(
      `WCAG 2.2 AA violation (DEC-008): ${normalized} is forbidden for normal text/links on light surfaces. Use ${ACCESSIBLE_UI_TOKENS.tealTextLightSurface} or ${ACCESSIBLE_UI_TOKENS.lavenderTextLightSurface}.`
    );
  }
}
