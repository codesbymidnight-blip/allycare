import { assertValidBrandName } from "@ap-care/shared";
import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const UNSAFE_PROD_MARKERS = ["synthetic", "change_me", "do_not_use", "replace_with"];

const envSchema = z
  .object({
    APP_ENV: z.enum(["development", "test", "staging", "demo", "production"]).default("development"),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_BRAND_NAME: z.string().min(1).default("AP Care").transform(assertValidBrandName),
    APP_DISPLAY_TIMEZONE: z.string().default("Africa/Lagos"),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    API_HOST: z.string().default("0.0.0.0"),
    WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
    DATABASE_URL: z
      .string()
      .min(1)
      .default("postgresql://ally_app_rw:synthetic_app_pw_change_me@127.0.0.1:55432/ap_care_dev"),
    DATABASE_AUTH_URL: z
      .string()
      .min(1)
      .default("postgresql://ally_auth_svc:synthetic_auth_pw_change_me@127.0.0.1:55432/ap_care_dev"),
    DATABASE_WORKER_URL: z
      .string()
      .min(1)
      .default("postgresql://ally_worker:synthetic_worker_pw_change_me@127.0.0.1:55432/ap_care_dev"),
    REDIS_URL: z.string().min(1).default("redis://127.0.0.1:6379"),
    SESSION_SECRET: z
      .string()
      .min(32, "SESSION_SECRET must be at least 32 characters")
      .default("synthetic_dev_session_secret_do_not_use_in_production_0123456789"),
    MFA_ENCRYPTION_KEY: z
      .string()
      .min(32, "MFA_ENCRYPTION_KEY must be at least 32 characters")
      .default("synthetic_dev_mfa_key_32bytes_0123456789abcdef"),
    MFA_ENCRYPTION_KEY_ID: z.string().min(1).max(32).default("k1"),
    MFA_ENCRYPTION_KEY_PREV: z.string().min(32).optional(),
    SESSION_COOKIE_NAME: z.string().default("ap_care_session"),
    CSRF_COOKIE_NAME: z.string().default("ap_care_csrf"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    // Unapproved external/government integrations MUST default strictly to false (NFR-019, WNT-004).
    INT_NDLEA_ENABLED: booleanFlag,
    INT_SIS_ENABLED: booleanFlag,
    INT_IDV_NIN_ENABLED: booleanFlag,
    INT_LIS_ENABLED: booleanFlag,
    INT_PSP_LIVE: booleanFlag,
    INT_SMS_LIVE: booleanFlag,
    INT_EMAIL_LIVE: booleanFlag
  })
  .superRefine((cfg, ctx) => {
    if (cfg.APP_ENV === "production") {
      for (const [key, val] of [
        ["SESSION_SECRET", cfg.SESSION_SECRET],
        ["MFA_ENCRYPTION_KEY", cfg.MFA_ENCRYPTION_KEY],
        ["DATABASE_URL", cfg.DATABASE_URL],
        ["DATABASE_AUTH_URL", cfg.DATABASE_AUTH_URL],
        ["DATABASE_WORKER_URL", cfg.DATABASE_WORKER_URL]
      ] as const) {
        const lower = val.toLowerCase();
        if (UNSAFE_PROD_MARKERS.some((marker) => lower.includes(marker))) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} MUST NOT use a default or synthetic placeholder value in production.`
          });
        }
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  return envSchema.parse(source);
}
