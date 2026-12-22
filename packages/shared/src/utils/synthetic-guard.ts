/**
 * Safety & brand hygiene guards enforced across runtime and seeders.
 */
export function assertSyntheticOnlyEnvironment(appEnv: string, nodeEnv: string): void {
  const a = appEnv.trim().toLowerCase();
  const n = nodeEnv.trim().toLowerCase();
  if (a === "production" || a === "prod" || n === "production") {
    throw new Error(
      "SAFETY ABORT (WNT-006): Synthetic fixtures and seeders MUST NEVER run against a production environment."
    );
  }
}

export function isNonProductionEnvironment(appEnv: string): boolean {
  const normalized = appEnv.trim().toLowerCase();
  return normalized !== "production" && normalized !== "prod";
}

/**
 * Enforces DEC-001 Nigerian acronym caution: never abbreviate "AP Care" to standalone "APC".
 */
export function assertValidBrandName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("APP_BRAND_NAME must be non-empty.");
  }
  if (/^apc$/i.test(trimmed)) {
    throw new Error(
      "BRAND HYGIENE VIOLATION (DEC-001): Never abbreviate 'AP Care' to standalone 'APC'."
    );
  }
  return trimmed;
}

export function utcNowIso(): string {
  return new Date().toISOString();
}
