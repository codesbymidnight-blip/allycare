/**
 * Pure domain guard preventing PII/PHI/clinical payloads from entering
 * `outbox_events` (BACKGROUND_PROCESSING.md / ARC-010, NFR-004).
 */
const FORBIDDEN_OUTBOX_KEYS = new Set<string>([
  "resultValue",
  "result_value",
  "analyte",
  "analytes",
  "matricNumber",
  "matric_number",
  "nin",
  "password",
  "passwordHash",
  "password_hash",
  "otp",
  "mfaSecret",
  "token",
  "pan",
  "cvv",
  "cardNumber"
]);

export function assertOutboxPayloadSafe(payload: Record<string, unknown>): void {
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_OUTBOX_KEYS.has(key)) {
      throw new Error(
        `OUTBOX_PII_FORBIDDEN (ARC-010): Key '${key}' must never be placed in transactional outbox payloads. Store entity UUID references only.`
      );
    }
    const val = payload[key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      assertOutboxPayloadSafe(val as Record<string, unknown>);
    }
  }
}
