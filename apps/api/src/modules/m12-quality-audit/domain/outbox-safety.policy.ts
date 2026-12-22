/**
 * Pure domain guard preventing PII/PHI/clinical payloads from entering
 * `outbox_events` (BACKGROUND_PROCESSING.md / ARC-010, NFR-004, F-05).
 * Normalizes keys (case-insensitive, strips `_` and `-`) and recurses into arrays.
 */
const NORMALIZED_FORBIDDEN_OUTBOX_KEYS = new Set<string>([
  "resultvalue",
  "analyte",
  "analytes",
  "matricnumber",
  "nin",
  "bvn",
  "dob",
  "dateofbirth",
  "email",
  "emailnormalized",
  "phone",
  "phonenumber",
  "password",
  "passwordhash",
  "otp",
  "mfasecret",
  "mfasecretref",
  "secret",
  "token",
  "tokenhash",
  "authorization",
  "cookie",
  "setcookie",
  "pan",
  "cvv",
  "cardnumber",
  "pin"
]);

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[_-]/g, "");
}

function scanValue(value: unknown, path: string): void {
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanValue(item, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      const normalized = normalizeKey(key);
      if (NORMALIZED_FORBIDDEN_OUTBOX_KEYS.has(normalized)) {
        throw new Error(
          `OUTBOX_PII_FORBIDDEN (ARC-010): Key '${key}' at '${path ? `${path}.` : ""}${key}' must never be placed in transactional outbox payloads. Store entity UUID references only.`
        );
      }
      scanValue(nested, path ? `${path}.${key}` : key);
    }
  }
}

export function assertOutboxPayloadSafe(payload: Record<string, unknown>): void {
  scanValue(payload, "");
}
