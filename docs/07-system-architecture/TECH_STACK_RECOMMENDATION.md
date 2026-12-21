# Ally Care — Proposed Technology Stack Recommendation

| Field | Value |
|---|---|
| **Document ID** | `ARC-003` |
| **Status** | `PROPOSED` (`DEC-013` — Pending Founder & Tech Lead Approval) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Sections 1, 5, 9, 11–14, 18) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`ARCHITECTURE_DECISION_RECORDS.md`](ARCHITECTURE_DECISION_RECORDS.md), [`../06-technology-strategy/MOBILE_APPLICATION_DECISION.md`](../06-technology-strategy/MOBILE_APPLICATION_DECISION.md) |

> **Cost & Version Caution:** All stack selections are **`PROPOSED`** (`DEC-013`) and optimised for a **bootstrapped Nigerian team** prioritising security, maintainability, hiring availability, and low operational overhead. Cloud pricing changes regularly; **exact monthly cost estimates must be verified live at provisioning time** (no fabricated vendor quotes are stated here). Always pin active **LTS / maintained stable releases** at Phase 2 start.

---

## 1. Selection Criteria

1. **Security & Compliance Readiness:** Strong typing, mature OWASP/auth libraries, native RLS, encryption at rest/in transit, active CVE patching.
2. **Nigerian Engineering Hiring Fit:** Broad talent availability for TypeScript, React/Next.js, Node.js, and PostgreSQL across Lagos, Abuja, Port Harcourt, and remote Nigerian engineering pools.
3. **Bootstrapped Operational Efficiency:** Minimal moving parts, generous managed-service entry tiers, clean local Docker-based dev setup.
4. **Zero Vendor Lock-In:** Standard protocols (PostgreSQL, Redis, S3 API, OpenAPI 3.1, OpenTelemetry, SMTP/REST adapters).
5. **Long-Term Support (LTS):** Avoid bleeding-edge alpha frameworks or abandoned packages.

---

## 2. Full Stack Recommendation Matrix (`DEC-013`)

| Layer | Recommended (`PROPOSED`) | Version / LTS Posture | Why Chosen | Alternatives Rejected & Why |
|---|---|---|---|---|
| **Language & Monorepo** | **TypeScript** (strict mode) + **pnpm workspaces** | Node.js current **Active LTS** (`22.x LTS` line) + TS `5.x` | Single language across Web, API, Workers, and OpenAPI types; fast disk-efficient installs. | Dual-language (Python/Go + TS) doubles tooling; Yarn/npm slower workspaces for small monorepos. |
| **Frontend / Web App** | **Next.js (App Router)** + **React** + **Tailwind CSS** + **Radix UI primitives** (accessible base) | Current stable Next.js LTS-aligned release + React `19.x` / Tailwind `4.x` (verify compat at start) | SSR/RSC speed for low-bandwidth 3G, clean route-group shells for 5 workspaces, accessible headless primitives (`WCAG 2.2 AA`). | Plain SPA (Vite) lacks SSR perf & clean server cookie framing; heavy component kits bloat mobile bundles and fight brand palette. |
| **Client State & Tables** | **TanStack Query** + **TanStack Table** + **TanStack Virtual** + **React Hook Form + Zod** | Current stable major | Predictable server-state cache clearing on tenant switch (`FR-003`), virtualised large tables (`NFR-009`), accessible schema-validated forms. | Redux Toolkit adds heavy boilerplate for mostly server-derived state. |
| **PWA Layer (Selective)** | **Web App Manifest** + **minimal custom/Serwist Service Worker** | Standard Web APIs | Static-shell caching only; zero clinical response caching (`TEC-001`). | Full offline-first IndexedDB sync (`PouchDB`/`RxDB`) violates safety boundary for clinical records. |
| **Backend API Framework** | **NestJS** running on **Fastify HTTP adapter** | Current stable NestJS + Fastify | Explicit module boundaries (`M01`–`M12`), DI, guards/interceptors, fast JSON throughput, native OpenAPI decorator generation. *(Bare Fastify acceptable only if lead strongly prefers minimal framework.)* | Express lacks modern perf/schema speed; microservices rejected (`ADR-001`); Django splits language stack. |
| **API Contract & Docs** | **OpenAPI 3.1** + **`zod` / `class-validator` strict DTOs** + generated typed client (`openapi-typescript`) | OpenAPI `3.1` | Single source of truth preventing frontend/backend contract drift (`NFR-018`). | GraphQL introduces query-cost DoS risks and weakens simple HTTP caching/idempotency for REST webhooks. |
| **Primary Database** | **PostgreSQL 16** | `16.x` (managed minor updates) | ACID transactions, native RLS, composite FKs, `FOR UPDATE` slot locking, JSONB config versioning, PITR backups (`ADR-002`). | MongoDB weaker for double-entry ledger; MySQL lacks native RLS. |
| **ORM & Migrations** | **Prisma ORM** *or* **Drizzle ORM** *(Recommend **Drizzle ORM** or **Prisma + raw SQL RLS migrations**)* | Stable release | *Trade-off:* **Drizzle** gives closer SQL transparency for composite FKs, RLS `SET LOCAL`, `FOR UPDATE`, CTEs, and ledger queries. **Prisma** offers faster CRUD ergonomics & schema visual clarity. Both require **versioned SQL migrations** for RLS policies, triggers, and `CHECK` constraints! | TypeORM suffers maintenance churn and leaky abstractions. |
| **Cache & Queues** | **Redis 7** (or Valkey 7+ drop-in) + **BullMQ** | Stable `7.x` | Mature Node/TS job queue with retries, backoff, rate limits, delayed jobs, DLQ, and worker concurrency control (`ADR-005`). | Kafka/RabbitMQ premature (`ADR-012`); cron-only scripts drop transient tasks. |
| **File / Object Storage** | **Private S3-compatible bucket** (AWS S3 / Cloudflare R2 / DigitalOcean Spaces — chosen per `DEC-017` residency) | Standard S3 API | Zero public ACLs, AES-256/KMS encryption, expiring signed URLs (`ADR-010`). | DB `BYTEA` blobs inflate backups; local disk breaks stateless API. |
| **Malware Scanning** | **ClamAV container/worker** (MVP baseline) behind `MalwareScannerPort` | Active signature feed | Free open-source baseline scanning uploads before promotion out of quarantine; upgradeable to managed cloud AV later. | Unscanned uploads expose staff workstations to malicious CSV/PDF payloads. |
| **Authentication & MFA** | **Custom server-side Auth module (`M01`)** using **`argon2` (Argon2id)** + HTTP-only DB-backed sessions (or short JWT + rotating opaque refresh) + **`otplib` (TOTP MFA)** + optional **SimpleWebAuthn** later | OWASP ASVS aligned | Zero third-party auth vendor storing Nigerian student health-portal user mappings; full control over multi-tenant context switching, MFA gates, step-up re-auth, and immediate revocation (`FR-001`–`FR-005`). | Consumer SaaS auth tools add recurring per-MAU fees and complicate multi-tenant lab-assignment + NDPA residency controls. |
| **Email Adapter** | Behind `EmailAdapterPort` — candidates: **Resend / Postmark / Amazon SES / ZeptoMail** | TLS HTTPS API | Transactional deliverability, bounce webhooks, template versioning (`FR-045`). Final vendor confirmed at provisioning. | Sending via raw Gmail SMTP hits rate limits and spam filters immediately. |
| **SMS Adapter (Nigeria)** | Behind `SmsAdapterPort` — candidates: **Termii / Africa's Talking / Infobip** (evaluating DND corporate route support) | TLS HTTPS API | Nigerian DND-compliant transactional route essential for appointment/OTP/update alerts (no clinical values!). | International-only SMS gateways suffer high drop rates on Nigerian MTN/Airtel/Glo/9mobile DND lines. |
| **Payment PSP Adapters** | Behind `PaymentProviderPort` — **adapter-ready for Paystack, Monnify, Flutterwave, and Remita** | Signed HMAC webhooks + S2S verify | **No single vendor locked (`ADR-009`).** Universities may mandate TSA/Remita or prefer Paystack/Monnify; checkout always hosted (zero PCI card fields). | Hardcoding one PSP SDK blocks institutional deals and creates failover risk. |
| **Testing Stack** | **Vitest** (unit/domain) + **Supertest** (API/contract) + **Testcontainers (PostgreSQL/Redis)** + **Playwright** (E2E + axe-core a11y) + **k6** (load & contention) | Active stable releases | Covers unit, DB/RLS integration, webhook replay, slot race tests, E2E role journeys, WCAG 2.2 AA scans, and `500`-session load profiles (`NFR-006`–`NFR-011`). | Manual-only testing fails safety gates (`NFR-020`). |
| **Observability** | **Pino** (structured redacted JSON logs) + **OpenTelemetry SDK** + **Sentry** (error tracking with PII scrub) + platform metrics / Grafana Cloud or Uptime check | Active stable | Fast low-overhead logging, end-to-end `correlation_id` tracing, exception triage without raw PHI leakage (`NFR-016`). | `console.log` leaks unredacted objects and loses correlation context. |
| **CI/CD & Security Scans** | **GitHub Actions** + **ESLint** (module-boundary rules) + **Prettier** + **Gitleaks** (secrets) + **Semgrep / CodeQL** (SAST) + **npm/pnpm audit / Dependabot** | Managed CI | Zero-infra CI with mandatory lint/typecheck/test/migration/security gates before deploy. | Manual FTP/SSH deploys invite config drift and leaked secrets. |
| **Containerisation** | **Docker** (minimal non-root Alpine/Debian-slim multi-stage images) | Docker Engine stable | Consistent runtime across local dev, staging, and production without Kubernetes (`ADR-012`). | Uncontainerised host installs cause "works on my machine" drift. |

---

## 3. Hosting Options & NDPA 2023 Data-Residency Considerations (`DEC-017`)

> **Legal Gate Reminder:** Before selecting a production cloud region or hosting vendor, **qualified Nigerian legal / NDPA 2023 counsel must confirm cross-border transfer rules, NDPC adequacy requirements, and institutional contract clauses** (`DEC-017`). Technical options below are *not* legal determinations.

| Option | Representative Setup | Pros for Bootstrapped Team | Trade-Offs / NDPA Considerations |
|---|---|---|---|
| **A. Managed Global PaaS + Managed DB (EU / Closest Region)** | Render / Railway / Fly.io (or Vercel for Web + managed API/Worker) + managed PostgreSQL + Redis + R2/S3 | Lowest ops burden; TLS/backups/deploys built in; fast pilot launch; low latency from Nigeria via EU (`Frankfurt`/`London`) or `Cape Town` edges. | Data hosted outside Nigeria requires **NDPA 2023 cross-border transfer basis**, DPA/SCCs, and university contract consent. |
| **B. AWS (`af-south-1` Cape Town or `eu-west-1` Ireland) / DigitalOcean** | Managed ECS/App Runner or EC2 + RDS PostgreSQL 16 + ElastiCache Redis + S3 + CloudWatch | Strongest enterprise compliance posture (ISO 27001, SOC 2), KMS key management, exact VPC isolation, PITR backups. | Slightly steeper setup/IAM learning curve and baseline fixed cost than entry PaaS. |
| **C. Nigerian Local Cloud / Tier-3 Data Centre Hosting** | Local Nigerian cloud/VPS provider (e.g., MainOne/Rack Centre ecosystem partners — verify specs & certifications directly!) | Strongest in-country data residency alignment for public/federal tertiary institutions insisting on Nigerian soil. | Must carefully verify managed PostgreSQL PITR, automated failover, KMS encryption, uptime SLA, and ops maturity before committing. |

**Recommended Phasing (`PROPOSED`):**
- **Development & Staging (Synthetic Data Only):** Low-cost Option A (`SYNTHETIC` fixtures only — zero real student data!).
- **Production Pilot:** Lock choice strictly **after** `DEC-017` legal + institutional residency review (prefer **Option B or verified Option C** if institution requires strict in-country hosting; document transfer safeguards explicitly if Option A/EU/SA is approved).

---

## 4. Recommended Stack Summary Decision (`DEC-013`)

**Proposed Canonical Stack:** `pnpm` monorepo · `TypeScript` · `Next.js App Router` + `Tailwind` + `Radix` + `TanStack` · `NestJS (Fastify)` + `OpenAPI 3.1` · `PostgreSQL 16` + `Drizzle ORM` (with SQL RLS migrations) · `Redis 7` + `BullMQ` · `S3-Compatible Storage` + `ClamAV` · `Argon2id` + `TOTP MFA` · `Pino` + `OpenTelemetry` + `Sentry` · `Vitest` + `Playwright` + `k6` · `GitHub Actions` + `Docker`.

*(Note: Final selection between Drizzle ORM vs Prisma ORM is a low-risk Technical Lead preference to confirm at Phase 2 kickoff; all architecture guarantees work identically with either provided SQL migrations manage RLS, triggers, and constraints.)*
