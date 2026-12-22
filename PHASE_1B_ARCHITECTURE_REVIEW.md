# AP Care — Phase 1b Architecture Consistency Review

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_ARCHITECTURE_REVIEW.md` |
| **Branch Audited** | `phase-1b-security-remediation` (`4bceffa80a077f31c1832fccd8247fbc24be3f8b`) |
| **Reference Specs** | `ARC-001` (`SYSTEM_ARCHITECTURE.md`), `ARC-002` (`ARCHITECTURE_DECISION_RECORDS.md`), `ARC-003` (`TECH_STACK_RECOMMENDATION.md`), `ARC-005` (`BACKEND_ARCHITECTURE.md`), `ARC-006` (`DATABASE_ARCHITECTURE.md`), `DAT-001` (`DATABASE_DESIGN.md`) |
| **Date** | `2026-12-22` (UTC) |

---

## 1. Stack & Resolved Version Verification (`ARC-003` / `DEC-013`)

| Layer | Approved Direction (`ARC-003`) | Implemented (`package.json` / `pnpm-lock.yaml`) | Status |
|---|---|---|---|
| **Package Manager & Node** | `pnpm@10.34.10` (pure-JS) + Node `22.x LTS` (CI) | `pnpm@10.34.10` (`packageManager` single source); CI uses Node `22` | **ALIGNED** |
| **Web Framework** | Next.js App Router + React 19 + Tailwind 4 | `next@15.5.31`, `react@19.3.1`, `tailwindcss@4.3.5`, `postcss@8.5.35` (override `>=8.5.18`) | **ALIGNED** |
| **Web UI Libraries** | Radix UI, TanStack Query/Table/Virtual, RHF, Selective PWA | Not yet installed | **DEFERRED** *(intentional — Phase 2/5)* |
| **API Framework** | NestJS + Fastify adapter + OpenAPI 3.1 | `@nestjs/core@11.2.14`, `@nestjs/common@11.2.14`, `fastify@5.12.10`, `@nestjs/platform-fastify`, `@nestjs/swagger` | **ALIGNED** |
| **Validation** | `zod` strict schemas | `zod@4.6.7` *(upgraded from v3 to patch `GHSA-mrhx-c7xc-m3w5`)* | **ALIGNED** *(version bumped — sync `ARC-003`)* |
| **Database & ORM** | PostgreSQL 16 + **Drizzle ORM** (locked `2026-12-22`) + raw SQL RLS migrations | `postgres:16-alpine` (`16.16`), `drizzle-orm@0.45.4` *(upgraded to patch `GHSA-gpj5-g38j-94v9`)*, `pg@8.23.1`, raw SQL `0001`/`0002`/`0003` | **ALIGNED** |
| **Cache & Queues** | Redis 7 + BullMQ | `redis:7-alpine`, `ioredis@5.11.1`, `bullmq@5.81.6` *(provisioned & installed; worker runtime pending)* | **PARTIAL** *(deferred runtime wiring)* |
| **Auth & MFA** | `@node-rs/argon2` (Argon2id) + zero-dep RFC 6238 TOTP MFA (`ARC-003` §4) | `@node-rs/argon2@2.2.2`, zero-dep `TotpService` (RFC 6238) | **ALIGNED** *(see discrepancy #5 below)* |
| **Observability** | Pino redacted logs + OpenTelemetry + Sentry | `pino@9.7.0` with depth 0–2 redaction; OTel & Sentry not yet wired | **PARTIAL** *(deferred Phase 2+)* |
| **Storage & AV** | Private S3-compatible + ClamAV behind adapters | MinIO + optional ClamAV profile in `docker-compose.yml`; SDK adapter not yet wired | **PARTIAL** *(deferred Phase 2+)* |
| **Prohibited Tech (`ADR-012`)** | No Kubernetes, Microservices, Kafka, Data Warehouse | None present | **ALIGNED** |

---

## 2. Boundary, Isolation & Contract Checks

| Architecture Invariant | Verification Result | Evidence |
|---|---|---|
| **5 Exact Workspaces** | **ALIGNED** | `apps/web/src/app/` implements `/student/home`, `/lab/dashboard`, `/institution/dashboard`, `/ops/dashboard`, `/qa/dashboard` (matching `DEC-025`). |
| **Modular Monolith Boundaries (`ADR-001`)** | **ALIGNED** | `eslint.config.mjs` enforces pure `domain/*`, blocks cross-module `infrastructure/*` imports, and blocks `m09-finance` → `m08-results` (Rule 11). |
| **Multi-Tenant Isolation (`ADR-006`)** | **ALIGNED (Stronger)** | All 8 operational tables enforce `FORCE RLS` with transaction-scoped `set_config(..., true)` and fail-closed defaults; verified live in PG16. |
| **API Contract (`DEC-025`, `DAT-005`)** | **ALIGNED** | `/api/v1` RFC 9457 error envelopes, opaque cursor pagination (`max 100`), zero legacy `/university/` or `/auth/login` UI routes; `openapi:check` zero drift. |
| **Feature Flags (`ADR-009`, `NFR-019`)** | **ALIGNED** | All 7 `INT_*` external/government flags default strictly to `false`. |

---

## 3. Documented Architecture Discrepancies (No Silent Spec Overwrites)

| # | Discrepancy | Spec Says | Implementation Has | Impact & Recommendation |
|---:|---|---|---|---|
| **D-01** | Database role count & names | `ARC-006` defines 3 roles (`ally_migrator`, `ally_app_rw`, `ally_readonly_ops`). | 4 roles (`ally_migrator`, `ally_app_rw`, `ally_auth_svc`, `ally_worker`); no `ally_readonly_ops` yet. | **Stronger security posture** (separates auth/worker from general runtime). Record in `ADR-013` and update `ARC-006` at Phase 2 start. |
| **D-02** | `M12` import of `AuthGuard` from `M01` | `ARC-005` §3 models `M12` as an audit sink without upward/peer coupling. | `apps/api/src/modules/m12-quality-audit/api/audit.controller.ts` imports `AuthGuard` from `m01-identity/api/auth.guard.ts` (allowed by ESLint since it is not `infrastructure/*`). | Low coupling today, but cleaner to extract `AuthGuard` + `AuthSessionPort` into `apps/api/src/shared/security/` in Phase 2. |
| **D-03** | Redis / BullMQ runtime wiring | `ARC-001` & `ARC-005` specify Redis for queues, rate limiting, and MFA counters. | Installed & healthy in Docker/CI, but `worker.ts` is a skeleton and `RateLimitService` / `lastUsedTotpStep` are in-memory (`R-01`, `R-03`). | Tracked cleanly in `PHASE_1B_REMAINING_GAPS.md`; wire Redis before multi-replica staging. |
| **D-04** | Web UI dependencies deferred | `ARC-003` lists Radix UI, TanStack Query/Table/Virtual, RHF, selective PWA. | Not yet added to `apps/web/package.json`. | Appropriate for Phase 1/1b minimal shells; install incrementally as Phase 2–5 screens are wired. |
| **D-05** | `otplib` vs zero-dep `TotpService` | `ARC-003` §2 table mentions `otplib`; `ARC-003` §4 summary specifies zero-dep RFC 6238 `TOTP MFA`. | Zero-dep RFC 6238 `TotpService` (`node:crypto`). | Internal minor mismatch in `ARC-003`; §4 matches reality. Clean up §2 row during doc sync. |
| **D-06** | New `/api/v1/admin/memberships` endpoints | Added in Phase 1b (`MembershipsController` + `openapi.json`). | Not yet listed in `docs/08-data-and-integrations/API_SPECIFICATION.md`. | Sync `API_SPECIFICATION.md` at Phase 2 kickoff. |
| **D-07** | `ADR-001`–`ADR-012` status labels | `ARC-002` still displays `PROPOSED` on all 12 ADRs. | `DEC-012` (PWA) and `DEC-013` (Drizzle/TS stack) are already approved and implemented. | Update approved ADR statuses formally during Phase 2 kickoff governance sync. |
| **D-08** | Drizzle TS schema vs SQL constraints | `DAT-001` lists composite FKs, `CHECK` constraints, and partial indexes. | Canonical SQL migrations (`0001`–`0003`) enforce ALL constraints; Drizzle `.ts` table definitions mirror columns + basic uniques only. | Document raw SQL migrations as canonical DDL authority; optionally mirror constraints in Drizzle TS files. |
