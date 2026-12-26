# AP Care — Phase 11 Delivery Report (Option C: Cloud Synthetic Staging Deployment Pack)

| Field | Value |
|---|---|
| **Document ID** | `REP-P11-001` |
| **Phase** | **Phase 11 — Option C: Cloud Synthetic Staging Deployment Pack** |
| **Branch** | `phase-11-cloud-staging-pack` *(branched off `main` @ `43ef13e`)* |
| **Prior Merged `main` Baseline** | `5453d3b` (Phase 10 merge) → `43ef13e` (hub update + Phase 11 CI branch prep) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(intact in ancestry)* |
| **Data Policy (`WNT-006`)** | **100% synthetic staging ONLY** (`APP_ENV=staging`, `NEXT_PUBLIC_APP_ENV=staging`; zero real secrets committed) |
| **Cloud Residency (`DEC-017`)** | **Platform-neutral / provisional staging only** (production provisioning hard-blocked by Terraform validation until legal opinion clears) |
| **Gate B Status** | **`NO-GO (BLOCKED)`** *(verified live exit `2` with `44/44 FORCE RLS`, `0` disallowed grants, `0` unapproved flags)* |
| **Date** | `2026-12-26` |

---

## 1. Executive Summary

Phase 11 packages the AP Care modular monolith (**`api`**, **`worker`**, **`web`** — zero Kubernetes, zero microservices, zero Kafka per `ADR-001`/`ADR-012`) for **100% synthetic cloud staging deployment**, stakeholder demos, full 15-minute `k6` load testing, and independent external penetration testing (`DEC-024`) while preserving strict cloud-region neutrality pending `DEC-017`.

---

## 2. Deliverables Created

| Artifact | Purpose & Key Guardrails |
|---|---|
| `infra/cloud/.env.staging.example` | Complete staging env template (`CHANGE_ME_*` placeholders only, zero real secrets), TLS Postgres/Redis URLs for all 4 `NOBYPASSRLS` roles, all 7 `INT_*` flags locked `false`, commented Gate B sign-off slots |
| `infra/cloud/Caddyfile` | Automatic TLS 1.2+/1.3 reverse proxy (`web:3000`, `api:3001`) with HSTS (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, and stripped `Server` header |
| `infra/cloud/docker-compose.cloud-staging.yml` | Cloud host Compose connecting `caddy`, non-root `api`, `worker`, and `web` (`NEXT_PUBLIC_APP_ENV=staging`) to external managed PG16 + Redis 7, with all 7 `INT_*` flags explicitly pinned `"false"` |
| `infra/cloud/terraform/{variables,main,outputs}.tf` | Platform-neutral Terraform 1.6+ blueprint defining private VPC subnets, managed PG16 (PITR + encryption), Redis 7 (TLS + AUTH), private encrypted S3 bucket (all public ACLs blocked + quarantine prefix), and non-root containers; `var.environment` validation hard-locks `"staging"` pending `DEC-017` |
| `infra/cloud/observability/alerts.yml` | Prometheus/Alertmanager rule group covering all **8 mandatory alert signals**: `ApiHigh5xxErrorRate`, `ApiReadinessCheckFailed`, `PostgresConnectionPoolExhausted`, `RedisOutageDetected`, `CommsDlqOrWebhookFailureSpike`, `UnexpectedBreakGlassGrant`, `CrossTenantForbiddenSpike`, `BackupOrDrJobFailed` |
| `infra/cloud/STAGING_DEPLOY_RUNBOOK.md` | End-to-end deploy, role bootstrap (`init-roles.sql`), migrate (`0001`–`0007`), synthetic + 10k load seed, `staging-smoke.mjs`, `gate-b-preflight.mjs`, `k6`, encrypted DR restore drill, and clean teardown runbook |
| `.github/workflows/container-staging.yml` | Builds `ap-care-api:staging`, `ap-care-worker:staging`, and `ap-care-web:staging` via Docker Buildx, runs **Trivy** (`CRITICAL,HIGH`, `ignore-unfixed: true`, `exit-code: "1"`), runs `validate-cloud-pack.mjs`, validates both Compose files, and supports optional `workflow_dispatch` post-deploy smoke test |
| `infra/scripts/validate-cloud-pack.mjs` | Automated fail-closed integrity validator checking all 9 deliverables, 7 `INT_*` flag locks, HSTS/headers, 8 alert rules, and `DEC-017` Terraform guard |

---

## 3. Local Verification Evidence

| Verification Gate | Command | Result | Exit Code |
|---|---|---|---|
| Cloud Pack Validator | `node infra/scripts/validate-cloud-pack.mjs` | `9 artifacts, 7 flags locked false, 8 alert rules, HSTS/headers & DEC-017 guard verified` | `0` |
| Local Staging Compose | `docker compose -f docker-compose.staging.yml config --quiet` | Valid YAML & interpolation | `0` |
| Cloud Staging Compose | `docker compose -f infra/cloud/docker-compose.cloud-staging.yml --env-file infra/cloud/.env.staging.example config --quiet` | Valid YAML & interpolation | `0` |
| PG16 + Redis 7, Migrations & Seed | `db:migrate` + `NODE_ENV=development pnpm db:seed:synthetic` | `7/7` migrations, `2` tenants, `19` users, `3` labs | `0` |
| Unit & Integration Suite | `REQUIRE_DB_TESTS=true pnpm test` | **`98/98` PASS** (`0` skipped) | `0` |
| Lint / Typecheck / OpenAPI | `pnpm lint && pnpm typecheck && pnpm openapi:check` | Clean / zero drift | `0` |
| Clean Production Build | `rm apps/web/.next && pnpm build` | **`30/30` static pages** | `0` |
| Playwright E2E + `axe-core` | `pnpm test:e2e` | **`66/66` PASS (`20.5 s`)** (`0` critical/serious WCAG violations) | `0` |
| Production Dependency Audit | `pnpm audit --prod` | `No known vulnerabilities found` | `0` |
| Gate B Hard-Stop Preflight | `node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` | Engineering Gate A **`PASS`** (`44/44 FORCE RLS`, `0` unapproved flags); Live Pilot **`NO-GO (BLOCKED)`** | `2` *(expected)* |

---

## 4. Residual Risks & Phase 12 Hand-Off

- **Cloud Residency & Provider Selection (`DEC-017`):** Terraform uses platform-neutral `terraform_data` blueprint resources until written NDPA 2023 cross-border legal opinion approves the production cloud region and provider.
- **Trivy Base Image Scan (`api`, `worker`, `web`):** Hardened `infra/docker/{api,web}.Dockerfile` by adding a `prod-deps` stage (`pnpm install --frozen-lockfile --prod`), removing empty `packages/shared/node_modules` copies, running `apk upgrade --no-cache`, stripping bundled `npm`/`npx`/`corepack`, and launching `next` directly. Verified locally with `aquasec/trivy:latest image --severity CRITICAL,HIGH --ignore-unfixed --exit-code 1` → **`TRIVY_API_EXIT=0`**, **`TRIVY_WEB_EXIT=0`**.
- **Gate B Remains `NO-GO (BLOCKED)`:** Ready to proceed to **Phase 12 (Option B — External `WS-4` Founder Legal, Clinical & Pen-Test Prep Pack)** so counsel, DPCO, MLSCN adviser, pen-tester, and pilot institution reviews can run in parallel.

**STOP CONDITION:** Awaiting explicit founder approval to merge `phase-11-cloud-staging-pack` into `main` and begin **Phase 12 (Option B — External `WS-4` Founder Prep Pack)**.
