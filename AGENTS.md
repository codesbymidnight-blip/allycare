# AP Care — Repository Agent Instructions (`AGENTS.md`)

> **Status:** `DRAFT — PENDING REVIEW` | **Version:** `1.1.0` | **Last Updated:** `2026-12-21`
> **Applies to:** All AI coding, design, research, security, QA, and documentation agents operating in this workspace.
> **Antigravity Companion:** [`GEMINI.md`](GEMINI.md) · [`ally-care-core-constraints.md`](.agents/rules/ally-care-core-constraints.md) · [`.agents/skills/`](.agents/skills/)

---

## 1. Identity & Business Purpose

- **Parent Organisation:** Ally Partners.
- **Product (Working Name):** **AP Care** *(endorsed as `AP Care — an Ally Partners platform`; adopted 2026-12-21 superseding legacy `SRC-001` name `Ally Care` due to `ALLYCare` / BAS Group conflict; rejected `ap Care - App` and `Ally Partner Care`)* — pending formal CAC & Trademarks Registry clearance (`DEC-001` = `PROPOSED`, [`NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md)). **Never abbreviate to standalone `APC`** (Nigerian political acronym).
- **Proposed Operating Entity:** AP Care Health Technologies Limited *(proposed, unverified — never state as incorporated or cleared)*.
- **Target Market:** Recognised Nigerian tertiary institutions (NUC universities, NBTE polytechnics, NCCE colleges of education), starting with **one approved pilot institution** before scaling.
- **Business Posture:** Bootstrapped **multi-tenant digital healthcare coordination platform** connecting tertiary institutions, students, and independently operated, MLSCN-verified partner laboratories.

---

## 2. Current Stage Gate — Pre-Development Only

> **HARD STOP:** This repository is in **Pre-Development Establishment (Documentation Only)**.
> - **DO NOT** create application code (`.ts`, `.tsx`, `.js`, `.py`, `.sql` migrations, `Dockerfile`), `package.json`, `tsconfig.json`, or install dependencies until **explicit founder approval** unlocks implementation (see [`PROJECT_CHARTER.md`](docs/00-foundation/PROJECT_CHARTER.md) §6–§7 and planned `docs/15-development-handoff/DEVELOPMENT_READINESS_CHECKLIST.md`).
> - **DO NOT** process, ingest, or store live student health or drug-screening data prior to Gate B legal, privacy (NDPA 2023 / NDPC GAID), clinical/laboratory governance, MLSCN verification, and security sign-off.

---

## 3. Source-of-Truth Hierarchy

Resolve conflicts strictly in this precedence order (full register: [`source-register.md`](docs/00-foundation/source-register.md)):

1. **Applicable Nigerian law, regulation, and qualified legal/clinical sign-off** (overrides everything).
2. **Founder-approved decisions (`APPROVED`)** in `DECISION_REGISTER.md` *(planned: `docs/14-governance/DECISION_REGISTER.md`)*.
3. **[`PROJECT_CHARTER.md`](docs/00-foundation/PROJECT_CHARTER.md)** & **`SRC-001`** (`Ally_Care_Technical_Architecture_and_Implementation_Brief.docx`, v1.0, 3 Dec 2026).
4. **`SRC-002`** (`ally_care_brand_identity.zip` + extracted [`brand-assets/BRAND_GUIDELINES.md`](source-materials/brand-assets/BRAND_GUIDELINES.md)).
5. **External verified research** in [`RESEARCH_SOURCE_REGISTER.md`](docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) (`EXT-xxx`).
6. **`PROPOSED` recommendations** across `docs/`. Always label facts vs. `PROPOSED` vs. `OPEN DECISION`.

---

## 4. Non-Negotiable Clinical & Business Boundaries (`SRC-001` §3)

Enforce across every doc, screen, API, schema, test, and future line of code:

- **Coordinator only:** AP Care does **not** own/operate labs, collect/process specimens, run tests, or interpret/validate/authorise results.
- **Lab accountability:** Independent, MLSCN-verified partner labs and authorised practitioners retain testing, validation, correction, and release responsibility.
- **Presumptive ≠ Definitive:** Preliminary immunoassay positives are **`presumptive_positive`** only (never diagnosis/`positive`/`failed_test`). Programmes MUST attach a confirmatory **GC-MS / LC-MS/MS** referral pathway (`FR-012`, `FR-033`).
- **Zero automated adverse actions:** Results MUST NEVER trigger automatic expulsion, admission denial, registration block, or disciplinary action (`FR-039`).
- **Aggregate default:** University dashboards default strictly to aggregate reporting with small-group suppression (`k`); student-level access requires an explicit authorised role, documented purpose, and immutable audit trail.
- **Outcome-neutral economics:** No fee, split, rebate, or staff incentive may depend on positive/negative outcomes.
- **Immutable history:** Result corrections create linked versioned amendments preserving the original record, reason, timestamp, and authorising professional (`FR-038`).
- **Server-side invariants:** Enforce tenancy, permissions, pricing, ledger balancing, and state transitions server-side — never rely solely on UI checks.
- **Qualified review gate:** Consent/lawful basis, disclosure, retention, MRO/confirmatory policy, and release rules require Nigerian legal, privacy, and clinical review before live use.

Full details: [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md).

---

## 5. Multi-Tenancy & Isolation Rules (`ADR-006`)

- Every institution is an isolated tenant keyed by immutable UUIDv7 **`tenant_id`**.
- **Never trust client-supplied `tenant_id`** in headers, body, query, or path; derive active tenant context strictly from server-verified session membership (mismatch → `HTTP 403` + audit event).
- Enforce 5-layer isolation: (1) Edge/Session, (2) typed `TenantContext` policy checks, (3) explicit `WHERE tenant_id` + composite FKs, (4) PostgreSQL **RLS (`FORCE ROW LEVEL SECURITY`, `NOBYPASSRLS`, `SET LOCAL`)** failing closed when unset, (5) scoped Redis keys, BullMQ payloads, private S3 prefixes, and **live authZ re-check at export download**.
- **Partner labs** are independent entities (`M05`) scoped strictly to active `(provider_id, tenant_id, programme_id, service_scope)` assignment grants.
- **AP Care Ops** has **zero blanket clinical-record access** — emergency inspection requires dual-controlled, time-bound, audited break-glass (`FR-055`).

Full details: [`MULTI_TENANCY_ARCHITECTURE.md`](docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) · [`ROLE_PERMISSION_MATRIX.md`](docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md).

---

## 6. Security, Privacy & Data Hygiene

- **Deny-by-default** across all APIs, routes, exports, and object storage (private S3 buckets, ClamAV quarantine scan, short-lived signed URLs).
- **Synthetic data only** in dev, staging, demos, screenshots, and AI prompts — **never** paste real PII/PHI into AI tools or logs.
- **No secrets in git** (use env/secret manager; rotate if exposed).
- **Zero PHI in URLs, logs, metrics, analytics, cache keys, or SMS/email/push alerts.** Notifications carry privacy-safe portal prompts only (`FR-045`).
- **Financial integrity:** Integer **`amount_kobo BIGINT`** only, balanced double-entry ledger (`DEBIT == CREDIT`), immutable posted journals (reversal journals for corrections), signed webhook verification + S2S re-verify, idempotency keys (`ADR-008`). See [`FINANCIAL_LEDGER_DESIGN.md`](docs/08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md).

---

## 7. Design System & 5-Workspace Rules

- **Five exact workspaces** (do not collapse into one): (1) Student Portal, (2) Laboratory Portal, (3) University Dashboard, (4) AP Care Operations Console, (5) Quality & Audit Workspace.
- **Twelve exact domain modules:** Identity & Membership, Tenant & Institution, Programme Management, Student Onboarding, Provider Network, Scheduling, Screening Coordination, Results, Finance, Communications, Dashboards & Reports, Quality, Support & Audit.
- **Untouched `SRC-002` palette:** `#3B3E95` (Primary), `#54C1C9` (Secondary), `#7A6FB8` (Supporting), `#272968` (Deep Surface), `#333333` (Neutral Text), `#F4F7FB` (Light Canvas).
- **Mandatory contrast rule (`DEC-008`):** Raw `#54C1C9` achieves only `2.13:1` on `#FFFFFF` / `1.98:1` on `#F4F7FB` — **do NOT use for light-surface text/links/badges**. Reserve for graphics, accents, or `#272968` dark surfaces; use `PROPOSED` `#1D6F77` (teal text) and `#5E5399` (lavender text) on light canvases. Target **WCAG 2.2 AA**.
- **Visual honesty:** No fake NDLEA/Ministry/MLSCN/university seals, stock testimonials, or mock data without a persistent **`SYNTHETIC DEMO DATA`** badge. Never use superseded assets in `source-materials/brand-assets/initial_concepts/`.

Full details: [`BRAND_GUIDELINES.md`](docs/05-brand-and-design/BRAND_GUIDELINES.md) · [`DESIGN_TOKENS.md`](docs/05-brand-and-design/DESIGN_TOKENS.md) · [`ACCESSIBILITY_GUIDELINES.md`](docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md).

---

## 8. Architecture Constraints & Future Coding Conventions

- **Proposed stack (`DEC-013`, [`TECH_STACK_RECOMMENDATION.md`](docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md)):** Modular monolith (`ADR-001`), **TypeScript strict mode** (`pnpm`), **Next.js App Router + Tailwind + Radix + TanStack**, **NestJS (Fastify)** + **OpenAPI 3.1**, **PostgreSQL 16** (RLS + SQL migrations), **Redis 7 + BullMQ** (transactional outbox), **private S3 + ClamAV**, **Argon2id + TOTP MFA**.
- **Deferred complexity (`ADR-012`):** Do **NOT** introduce Kubernetes, microservices, Kafka, RabbitMQ, or a dedicated data warehouse without measured triggers and a new ADR.
- **Adapter pattern (`ADR-009`):** Payments (`Paystack`, `Monnify`, `Flutterwave`, `Remita`), SMS, email, and malware scanning MUST sit behind swappable ports — zero vendor lock-in.
- **Testing expectations (post-approval):** Automated unit, DB/RLS integration (`TC-SEC`), ledger balance/replay (`TC-FIN`), concurrency slot-lock, OpenAPI contract, Playwright E2E + axe-core a11y (`TC-ACC`), and k6 load (`TC-PERF`) suites (`docs/10-quality-assurance/`).

---

## 9. Prohibited Assumptions

- **Never** hardcode historic AE-FUNAI `₦30,000` pricing or `30/70` revenue split as defaults (`DEC-004`).
- **Never** claim NDLEA, Federal Ministry of Education, or government mandate, endorsement, partnership, or portal integration.
- **Never** invent market figures, competitor metrics (mark `"Not publicly disclosed"`), vendor quotes, URLs, or legal/regulatory approvals.
- **Never** clear `DEC-001` (`AP Care` name/CAC/trademark) without qualified Nigerian IP counsel, and **never** abbreviate `AP Care` to standalone `APC` or revert to `Ally Care` / `Ally Partner Care` / `ap Care - App`.
- **Never** substitute AI output for qualified medical, toxicology, legal, privacy, or tax advice.

---

## 10. Documentation Updates, ADRs & Approval Gates

- Every major document uses a metadata header (`Document ID`, `Status`, `Version`, `Last Updated`, `Owner`, `Source References`, `Dependencies`) and canonical IDs (`DEC-xxx`, `ADR-xxx`, `FR-xxx`, `NFR-xxx`, `US-STU/LAB/UNI/OPS/QA-xx`, `SCR-PUB/STU/LAB/UNI/OPS/QA-xx`, `TC-DOM/SEC/FIN/ACC/PERF-xx`, `RSK-xxx`, `EXT-xxx`).
- Structural changes require a new/updated ADR in [`ARCHITECTURE_DECISION_RECORDS.md`](docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) — never silently overwrite `APPROVED` decisions.
- Decision lifecycle statuses: `PROPOSED`, `APPROVED`, `REJECTED`, `DEFERRED`, `BLOCKED`.
- **Mandatory workflow:** Before starting specialised tasks, load the matching project skill under [`.agents/skills/`](.agents/skills/):
  - Discovery & Strategy: `ally-product-discovery` · `ally-market-research` · `ally-product-management`
  - Experience & Brand: `ally-ux-design` · `ally-design-system`
  - Clinical, Security & Finance: `ally-healthcare-domain` · `ally-security-and-privacy` · `ally-financial-integrity`
  - Engineering & Governance: `ally-system-architecture` · `ally-quality-assurance` · `ally-documentation-governance` · `ally-development-readiness`
