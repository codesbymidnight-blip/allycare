# AP Care — Cloud Synthetic Staging Operations Runbook

> **DATA COMPLIANCE NOTICE (`WNT-006`):** This runbook deploys a **100% synthetic staging environment** for stakeholder demos, 15-minute `k6` load testing, and independent external penetration testing (`DEC-024`). **Zero real student PII, specimens, clinical results, live PSP keys, or operational SMS/email credentials** are permitted. **Gate B remains `NO-GO (BLOCKED)`.**

---

## 1. Prerequisites & Security Boundaries

- Cloud VM or container host with Docker Engine + Compose v2 (`>= 2.24`), DNS records pointing `STAGING_WEB_DOMAIN` and `STAGING_API_DOMAIN` at the host (`80`/`443` only).
- Managed **PostgreSQL 16** (TLS required, automated encrypted PITR backups, private subnet only) and managed **Redis 7** (TLS + AUTH, private subnet only).
- Private encrypted S3-compatible object storage bucket (all public ACLs blocked, `quarantine/` & `verified/` prefixes).
- **Cloud region (`DEC-017`):** Select any provisional region solely for synthetic staging; production deployment requires written NDPA 2023 cross-border residency legal sign-off.
- All 7 unapproved flags locked `"false"`: `INT_NDLEA_ENABLED`, `INT_SIS_ENABLED`, `INT_IDV_NIN_ENABLED`, `INT_LIS_ENABLED`, `INT_PSP_LIVE`, `INT_SMS_LIVE`, `INT_EMAIL_LIVE`.

---

## 2. Bootstrap Managed Database Roles (Run Once)

Run as the managed PostgreSQL administrator against the empty `ap_care_staging` database:

```bash
psql "$DATABASE_SUPERUSER_URL" -v ON_ERROR_STOP=1 -f infra/docker/postgres/init-roles.sql
```

Immediately rotate the passwords of `ally_migrator`, `ally_app_rw`, `ally_auth_svc`, and `ally_worker` using your secret manager, keeping all four roles `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, and `NOBYPASSRLS`.

---

## 3. Configure `.env.staging` & Deploy Containers

1. Copy the template and populate secrets from your KMS / Vault (never commit `.env.staging`):
   ```bash
   cp infra/cloud/.env.staging.example infra/cloud/.env.staging
   ```
2. Validate config & flag locks before starting:
   ```bash
   node infra/scripts/validate-cloud-pack.mjs
   STAGING_ENV_FILE=.env.staging docker compose -f infra/cloud/docker-compose.cloud-staging.yml --env-file infra/cloud/.env.staging config --quiet
   ```
3. Build and launch non-root `api`, `worker`, `web`, and TLS `caddy`:
   ```bash
   STAGING_ENV_FILE=.env.staging docker compose -f infra/cloud/docker-compose.cloud-staging.yml --env-file infra/cloud/.env.staging up -d --build
   ```

---

## 4. Migrate & Seed Synthetic Data (`FORCE RLS` Enforced)

```bash
# Apply migrations 0001..0007 as ally_migrator (enforces FORCE RLS on 44/44 tables)
DATABASE_MIGRATOR_URL="$DATABASE_MIGRATOR_URL" pnpm db:migrate

# Seed base synthetic fixtures (2 tenants, 19 .invalid users, 3 synthetic labs)
# NOTE: db:seed:synthetic aborts intentionally when NODE_ENV=production
NODE_ENV=development DATABASE_MIGRATOR_URL="$DATABASE_MIGRATOR_URL" pnpm db:seed:synthetic

# Optional: seed 10,000 synthetic students for k6 load testing
NODE_ENV=development DATABASE_MIGRATOR_URL="$DATABASE_MIGRATOR_URL" pnpm db:seed:load
```

---

## 5. Post-Deploy Smoke & Gate B Audit

```bash
# Verify /health/live, /health/ready, security headers, API docs, and SYNTHETIC DEMO DATA banner
node infra/scripts/staging-smoke.mjs --api="https://$STAGING_API_DOMAIN" --web="https://$STAGING_WEB_DOMAIN"

# Verify Engineering Gate A passes and Gate B remains hard-locked (expects exit 0 in staging-audit)
DATABASE_MIGRATOR_URL="$DATABASE_MIGRATOR_URL" node infra/scripts/gate-b-preflight.mjs --mode=staging-audit
```

Or trigger `.github/workflows/container-staging.yml` via **Actions → Run workflow** supplying `staging_api_url` and `staging_web_url`.

---

## 6. Run `k6` Load Suite (`TC-PERF-01`–`07`) & DR Restore Drill

```bash
# Execute 15-minute sustained load + burst + booking race + webhook replay against staging ONLY
# Requires X-Ally-Env: staging header guard
k6 run -e BASE_URL="https://$STAGING_API_DOMAIN" tests/load/tc-perf-01-sustained.js

# Verify encrypted backup & isolated restore drill (0 kobo ledger variance, 44/44 FORCE RLS)
bash infra/scripts/dr-restore-drill.sh
```

---

## 7. Alerting & Incident Response

Load `infra/cloud/observability/alerts.yml` into Prometheus/Alertmanager covering all 8 baseline alerts (`ApiHigh5xxErrorRate`, `ApiReadinessCheckFailed`, `PostgresConnectionPoolExhausted`, `RedisOutageDetected`, `CommsDlqOrWebhookFailureSpike`, `UnexpectedBreakGlassGrant`, `CrossTenantForbiddenSpike`, `BackupOrDrJobFailed`).

---

## 8. Clean Teardown (Post-Demo / Post-Pentest)

```bash
docker compose -f infra/cloud/docker-compose.cloud-staging.yml down -v
```

Destroy the temporary staging database snapshot and revoke all staging secrets after the penetration test or stakeholder review window closes.
