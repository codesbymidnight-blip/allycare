#!/usr/bin/env node
/**
 * Validates the Phase 11 (Option C) Cloud Synthetic Staging Deployment Pack.
 * Fails closed (exit 1) if any artifact is missing, any unapproved INT_* flag is enabled,
 * mandatory TLS/security headers or alerts are absent, or DEC-017 staging-only guards weaken.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const errors = [];

const requiredFiles = [
  "infra/cloud/.env.staging.example",
  "infra/cloud/Caddyfile",
  "infra/cloud/docker-compose.cloud-staging.yml",
  "infra/cloud/terraform/variables.tf",
  "infra/cloud/terraform/main.tf",
  "infra/cloud/terraform/outputs.tf",
  "infra/cloud/observability/alerts.yml",
  "infra/cloud/STAGING_DEPLOY_RUNBOOK.md",
  ".github/workflows/container-staging.yml"
];

for (const rel of requiredFiles) {
  if (!existsSync(join(root, rel))) {
    errors.push(`Missing required Phase 11 artifact: ${rel}`);
  }
}

const lockedFlags = [
  "INT_NDLEA_ENABLED",
  "INT_SIS_ENABLED",
  "INT_IDV_NIN_ENABLED",
  "INT_LIS_ENABLED",
  "INT_PSP_LIVE",
  "INT_SMS_LIVE",
  "INT_EMAIL_LIVE"
];

const read = (rel) => readFileSync(join(root, rel), "utf8");

if (errors.length === 0) {
  const envExample = read("infra/cloud/.env.staging.example");
  if (!/^APP_ENV=staging$/m.test(envExample)) errors.push(".env.staging.example must set APP_ENV=staging");
  if (!/^NEXT_PUBLIC_APP_ENV=staging$/m.test(envExample)) {
    errors.push(".env.staging.example must set NEXT_PUBLIC_APP_ENV=staging");
  }
  for (const flag of lockedFlags) {
    if (!new RegExp(`^${flag}=false$`, "m").test(envExample)) {
      errors.push(`.env.staging.example must lock ${flag}=false`);
    }
  }

  const compose = read("infra/cloud/docker-compose.cloud-staging.yml");
  for (const flag of lockedFlags) {
    if (!new RegExp(`${flag}:\\s*"false"`).test(compose)) {
      errors.push(`docker-compose.cloud-staging.yml must lock ${flag}: "false"`);
    }
  }

  const caddy = read("infra/cloud/Caddyfile");
  for (const header of [
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy"
  ]) {
    if (!caddy.includes(header)) {
      errors.push(`Caddyfile missing mandatory security header: ${header}`);
    }
  }

  const tfVars = read("infra/cloud/terraform/variables.tf");
  if (!tfVars.includes('var.environment == "staging"')) {
    errors.push("terraform/variables.tf must guard environment == 'staging' pending DEC-017");
  }
  if (!tfVars.includes("DEC-017")) {
    errors.push("terraform/variables.tf must document DEC-017 residency neutrality");
  }

  const alerts = read("infra/cloud/observability/alerts.yml");
  for (const alertName of [
    "ApiHigh5xxErrorRate",
    "ApiReadinessCheckFailed",
    "PostgresConnectionPoolExhausted",
    "RedisOutageDetected",
    "CommsDlqOrWebhookFailureSpike",
    "UnexpectedBreakGlassGrant",
    "CrossTenantForbiddenSpike",
    "BackupOrDrJobFailed"
  ]) {
    if (!alerts.includes(`alert: ${alertName}`)) {
      errors.push(`alerts.yml missing required alert rule: ${alertName}`);
    }
  }
}

if (errors.length > 0) {
  console.error("Cloud staging pack validation FAILED:");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Cloud staging pack validation PASSED (${requiredFiles.length} artifacts, ${lockedFlags.length} flags locked false, 8 alert rules, HSTS/headers & DEC-017 guard verified).`
);
