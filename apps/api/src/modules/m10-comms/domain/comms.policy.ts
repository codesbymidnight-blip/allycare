/**
 * M10 — Pure Communications Privacy & Policy Logic (FR-045, WNT-003).
 * ZERO framework, DB, HTTP, or Redis imports (ARC-005).
 */

const FORBIDDEN_PHI_PATTERNS: readonly RegExp[] = [
  /\bpresumptive\b/i,
  /\bpositive\b/i,
  /\bnegative\b/i,
  /\bcannabis\b/i,
  /\bmarijuana\b/i,
  /\bthc\b/i,
  /\bcocaine\b/i,
  /\bopiate\b/i,
  /\bopioid\b/i,
  /\bamphetamine\b/i,
  /\bmethamphetamine\b/i,
  /\bgc-ms\b/i,
  /\blc-ms\b/i,
  /\bspecimen\b/i,
  /\bbearer\s+[a-z0-9._-]+/i,
  /\bap_care_session\b/i,
  /\bpassword\b/i,
  /\botp\b/i,
  /\b\d{6}\b/
];

export type NotificationCategory =
  | "security"
  | "legal"
  | "appointment"
  | "payment"
  | "result_ready"
  | "support"
  | "system";

export interface NotificationPrefState {
  readonly emailEnabled: boolean;
  readonly smsEnabled: boolean;
  readonly inAppEnabled: boolean;
}

/**
 * Ensures zero clinical outcomes, drug/analyte names, session tokens, or OTP codes
 * ever appear inside notification subjects or bodies.
 */
export function findForbiddenPhiTerm(subject: string, body: string): string | null {
  const combined = `${subject}\n${body}`;
  for (const pattern of FORBIDDEN_PHI_PATTERNS) {
    const match = combined.match(pattern);
    if (match) {
      return match[0];
    }
  }
  return null;
}

/**
 * Security and legal notifications cannot be opted out by user preferences.
 */
export function enforceMandatoryAlertChannels(
  category: NotificationCategory,
  channel: "in_app" | "email" | "sms",
  prefs: NotificationPrefState
): boolean {
  if (category === "security" || category === "legal") {
    return true;
  }
  if (channel === "in_app") return prefs.inAppEnabled;
  if (channel === "email") return prefs.emailEnabled;
  return prefs.smsEnabled;
}
