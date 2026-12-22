import pino, { type DestinationStream, type Logger } from "pino";

const BASE_SENSITIVE_FIELDS = [
  "password",
  "passwordHash",
  "password_hash",
  "token",
  "tokenHash",
  "token_hash",
  "accessToken",
  "refreshToken",
  "mfaSecret",
  "mfaSecretRef",
  "mfa_secret_ref",
  "otp",
  "recoveryCode",
  "authorization",
  "cookie",
  "set-cookie",
  "matricNumber",
  "matric_number",
  "nin",
  "bvn",
  "dob",
  "dateOfBirth",
  "email",
  "emailNormalized",
  "email_normalized",
  "phone",
  "resultValue",
  "result_value",
  "analyte",
  "analytes",
  "pan",
  "cardNumber",
  "cvv",
  "pin"
] as const;

/**
 * Mandatory Pino redaction list covering depth 0, 1, and 2 plus HTTP headers (F-09).
 * Zero PII, PHI, clinical outcomes, auth secrets, or payment card fields in logs!
 */
export const REDACTED_LOG_PATHS: readonly string[] = [
  ...BASE_SENSITIVE_FIELDS,
  ...BASE_SENSITIVE_FIELDS.map((k) => `*.${k}`),
  ...BASE_SENSITIVE_FIELDS.map((k) => `*.*.${k}`),
  "req.headers.authorization",
  "req.headers.cookie",
  "req.headers[\"x-csrf-token\"]",
  "res.headers[\"set-cookie\"]",
  "headers.authorization",
  "headers.cookie",
  "headers[\"set-cookie\"]"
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
