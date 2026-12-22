import pino, { type DestinationStream, type Logger } from "pino";

/**
 * Mandatory Pino redaction list (AUDIT_AND_LOGGING_POLICY.md / SEC-007, NFR-004).
 * Zero PII, PHI, clinical outcomes, auth secrets, or payment card fields in logs!
 */
export const REDACTED_LOG_PATHS: readonly string[] = [
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "mfaSecret",
  "otp",
  "recoveryCode",
  "authorization",
  "cookie",
  "matricNumber",
  "nin",
  "email",
  "phone",
  "resultValue",
  "analyte",
  "pan",
  "cardNumber",
  "cvv",
  "pin",
  "*.password",
  "*.passwordHash",
  "*.token",
  "*.accessToken",
  "*.refreshToken",
  "*.mfaSecret",
  "*.otp",
  "*.recoveryCode",
  "*.authorization",
  "*.cookie",
  "*.matricNumber",
  "*.nin",
  "*.email",
  "*.phone",
  "*.resultValue",
  "*.analyte",
  "*.pan",
  "*.cardNumber",
  "*.cvv",
  "*.pin",
  "req.headers.authorization",
  "req.headers.cookie",
  "headers.authorization",
  "headers.cookie"
];

export function createRedactedLogger(
  options: { level?: string; destination?: DestinationStream } = {}
): Logger {
  const pinoOptions: pino.LoggerOptions = {
    level: options.level ?? "info",
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: [...REDACTED_LOG_PATHS],
      censor: "[REDACTED]"
    },
    base: { service: "ap-care-api" }
  };
  return options.destination ? pino(pinoOptions, options.destination) : pino(pinoOptions);
}
