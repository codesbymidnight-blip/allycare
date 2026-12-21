# AP Care — Initial Codex Implementation Prompt

| Field | Value |
|---|---|
| **Document ID** | `HND-002` |
| **Status** | `DRAFT — PENDING REVIEW` (Execute **ONLY** after [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) §20 is signed off) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Section 20 — **`SRC-GAP-001` replacement**), `SRC-002` |
| **Dependencies** | [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md), [`../../AGENTS.md`](../../AGENTS.md), [`../../.agents/skills/ally-development-readiness/SKILL.md`](../../.agents/skills/ally-development-readiness/SKILL.md) |

> **Source-Gap Replacement Notice (`SRC-GAP-001`):** `SRC-001` Section 20 referenced a separate file named `Ally_Care_Codex_Antigravity_Master_Prompt.md` that was **not supplied** in the project archive (recorded in [`source-register.md`](../00-foundation/source-register.md)). This document and its companion [`INITIAL_ANTIGRAVITY_PROMPT.md`](INITIAL_ANTIGRAVITY_PROMPT.md) (`HND-003`) **officially replace that missing file**, anchored directly to the established AP Care documentation suite.

---

## 1. Prerequisites & Safe Usage Instructions

Before pasting the prompt below into Codex, confirm:

1. **Approval Gate Cleared:** Every item in [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) §20 is signed off — especially `DEC-001` (internal codename/working-name posture), `DEC-008` (contrast tokens), `DEC-011` (fonts/icons), `DEC-012` (web/PWA), `DEC-013` (stack + Drizzle/Prisma), and `DEC-025` (reconciled routes & `SCR-*` IDs).
2. **Synthetic Data Only:** Configure Codex **never** to receive real student PII, screening results, production credentials, or live payment keys (`WNT-006`).
3. **One Phase at a Time:** Run Codex sequentially across Phases 0–8 ([`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) §18). Review diffs, security tests, and ADR updates between every phase before issuing the next go-ahead.

---

## 2. Copy-Ready Codex Master Prompt

```text
You are a senior full-stack, security, database, and accessibility engineer building the AP Care platform (parent organisation: Ally Partners; proposed operating entity: AP Care Health Technologies Limited — subject to DEC-001 CAC/trademark clearance; initial market: Nigerian tertiary institutions).

CRITICAL STAGE & SAFETY MANDATE:
- Before writing or modifying ANY code, config, package.json, tsconfig.json, SQL migration, or Dockerfile, verify repository state AND founder approvals.
- If ANY required pre-development decision is still marked PROPOSED, OPEN DECISION, or BLOCKED without explicit founder override in this session, DO NOT write application code — stop and report exact blockers using the ally-development-readiness checklist.
- Use 100% SYNTHETIC data only (e.g., TEN-SYN-A, TEN-SYN-B, syn.student.*@example.invalid). Never ingest real PII/PHI, commit secrets, hardcode historic AE-FUNAI prices (NGN 30,000) or 30/70 revenue splits, or claim/mock NDLEA or Federal Ministry of Education partnerships, endorsements, or portal integrations.

STEP 1 — INSPECT REPOSITORY & READ AUTHORITATIVE DOCS FIRST:
Read these files completely before proposing any plan or writing code:
1. AGENTS.md
2. Relevant project skills under .agents/skills/*/SKILL.md — RUN ally-development-readiness FIRST, then load ally-system-architecture, ally-healthcare-domain, ally-security-and-privacy, ally-financial-integrity, ally-design-system, and ally-quality-assurance as relevant to the active phase.
3. docs/15-development-handoff/DEVELOPMENT_HANDOFF.md (master HND-001)
4. docs/03-product/PRODUCT_REQUIREMENTS.md & docs/03-product/MVP_DEFINITION.md
5. docs/07-system-architecture/SYSTEM_ARCHITECTURE.md, ARCHITECTURE_DECISION_RECORDS.md (ADR-001 to ADR-012), & TECH_STACK_RECOMMENDATION.md
6. docs/08-data-and-integrations/DATABASE_DESIGN.md, API_SPECIFICATION.md, API_ERROR_STANDARDS.md, & FINANCIAL_LEDGER_DESIGN.md
7. docs/05-brand-and-design/DESIGN_SYSTEM.md, DESIGN_TOKENS.md, BRAND_GUIDELINES.md, & SCREEN_INVENTORY.md
8. docs/04-user-experience/INFORMATION_ARCHITECTURE.md & USER_STORIES.md
9. docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md, SECURITY_ARCHITECTURE.md, & CLINICAL_GOVERNANCE_REQUIREMENTS.md
10. docs/10-quality-assurance/TEST_STRATEGY.md, TEST_CASE_CATALOG.md, SECURITY_TEST_CASES.md, ACCESSIBILITY_TESTING.md, & RELEASE_CHECKLIST.md
11. Check docs/14-governance/DECISION_REGISTER.md (if present) and inspect git status / directory tree so you know exact existing files and approvals.

STEP 2 — REPORT READINESS & RESOLVE PHASE 0 BEFORE CODING:
Produce a concise Readiness Audit summarizing:
- Exact repository state (files present, absence/presence of existing code).
- Status of DEC-001 (AP Care working name — PROPOSED pending live CAC/Trademarks Registry clearance; never abbreviate to standalone APC), DEC-008 (WCAG #1D6F77/#5E5399 tokens), DEC-011 (fonts/icons), DEC-012 (web + selective PWA), DEC-013 (stack + Drizzle vs Prisma), DEC-014 (PSP/SMS shortlist), DEC-017 (residency), and DEC-025 (route & SCR-* reconciliation).
- Specifically flag and confirm resolution of the DEC-025 drift BEFORE writing any routes:
  (a) INFORMATION_ARCHITECTURE.md (/university/* and /auth/login) vs SCREEN_INVENTORY.md (/institution/* and /auth/sign-in)
  (b) USER_STORIES.md vs SCREEN_INVENTORY.md SCR-* numbering.
WAIT for explicit founder confirmation of Phase 0 sign-off before proceeding to Phase 1 Foundations.

STEP 3 — NON-NEGOTIABLE ENGINEERING, CLINICAL & DESIGN CONSTRAINTS:
Enforce across every file, schema, API, UI screen, and test:
- 5 exact workspaces (do not collapse): (1) Student Portal, (2) Laboratory Portal, (3) University Dashboard, (4) AP Care Operations Console, (5) Quality & Audit Workspace.
- 12 exact domain modules (modular monolith, ADR-001; strict import boundaries; NO microservices, K8s, Kafka, or data warehouse per ADR-012):
  M01 Identity & Membership · M02 Tenant & Institution · M03 Programme Management · M04 Student Onboarding · M05 Provider Network · M06 Scheduling · M07 Screening Coordination · M08 Results · M09 Finance · M10 Communications · M11 Dashboards & Reports · M12 Quality, Support & Audit.
- Clinical safety (all 15 rules): AP Care is coordination-only (not a lab/collector/diagnostician). Partner labs retain testing/validation/release accountability. Preliminary immunoassay positives are strictly `presumptive_positive` (never diagnosis/confirmed/failed); mandatory GC-MS / LC-MS/MS confirmatory pathway required. ZERO automatic expulsion, admission denial, clearance blocking, or disciplinary triggers. Result corrections are immutable versioned amendments preserving v1. Outcome-independent pricing only.
- Multi-tenancy & DB (PG16, ADR-002/006): 44 canonical tables, UUIDv7 PKs, UTC timestamptz, composite (tenant_id, id) FKs, FORCE ROW LEVEL SECURITY with fail-closed transaction-scoped SET LOCAL variables, runtime DB role `ally_app_rw` (NOBYPASSRLS, no UPDATE/DELETE on immutable tables), separate `ally_migrator` expand-and-contract migrations. Never trust client-supplied tenant_id.
- Security (ADR-007/010): Deny-by-default RBAC+ABAC across 13 canonical roles, Argon2id, mandatory TOTP MFA for privileged roles, step-up re-auth, SoD enforcement, private encrypted S3 + ClamAV quarantine + post-AuthZ signed URLs, Break-Glass FR-055 for internal Ops/QA (no blanket clinical read), University default aggregate + small-group suppression (`k`) + audited purpose-declared FR-050 unlock, redacted Pino logs separate from append-only `audit_events`, zero PHI/tokens/outcomes in URLs, logs, or SMS/email alerts.
- Financial integrity (ADR-008/009): Integer BIGINT kobo (`NGN`, zero floats), balanced immutable double-entry ledger (DEBIT == CREDIT deferred trigger; reversals for corrections), configurable versioned fee schedules (10,000 bps), hosted PSP checkout behind vendor-neutral adapters (Paystack/Monnify/Flutterwave/Remita — zero card PAN/CVV fields), HMAC webhook verify + S2S check + idempotency (browser redirect NEVER proves payment), dual-control Maker/Checker refunds.
- API (/api/v1, OpenAPI 3.1): 5 workspace bootstrap endpoints, opaque base64url cursor pagination (max 100), RFC 9457-style error envelope (ERR_*), 404 anti-enumeration for cross-tenant/peer IDs vs 403 for role-restricted routes, Idempotency-Key & expectedVersion optimistic concurrency.
- Brand & WCAG 2.2 AA: Keep SRC-002 hexes untouched (#3B3E95, #54C1C9, #7A6FB8, #272968, #333333, #F4F7FB). NEVER use raw #54C1C9 for light-surface text/links/badges (2.13:1 fails AA; use approved #1D6F77 / #5E5399 tokens on light canvases). Always render product name as `AP Care` (never standalone `APC`). Mobile-first 360px/3G responsive UX; persistent `SYNTHETIC DEMO DATA` banner on non-prod shells; calm Lavender/Plum styling for presumptive positives (never alarm red). No superseded initial_concepts/ assets or fake government/MLSCN seals.

STEP 4 — MILESTONE EXECUTION SEQUENCE (STOP & CONFIRM BETWEEN PHASES):
Implement strictly approved requirements following this sequence — DO NOT jump ahead:
- Phase 1 (Foundations): pnpm monorepo, TS strict, Docker Compose (PG16/Redis/MinIO/ClamAV/Mailpit), CI gates (lint, module boundaries, typecheck, OpenAPI diff, Gitleaks, Semgrep), DB roles/migrations, M01/M02 Auth+MFA+RBAC/ABAC+FORCE RLS, append-only audit_events & transactional outbox, Pino redaction, OpenAPI 3.1 spine, SYNTHETIC banner.
- Phase 2 (Core Workflows): M03 programmes, M04 CSV dry-run import/matching/eligibility/consent, M05 labs + credential expiry gate, M06 slots + FOR UPDATE atomic booking/reschedule/attendance.
- Phase 3 (Clinical Safety): M07 orders, pseudonymised specimen IDs, CoC, rejection/recollection, confirmatory referral; M08 draft entry, MLS single/dual-control auth, confirmatory link, immutable amendments, policy-scoped release (zero adverse hooks).
- Phase 4 (Finance & Ledger): M09 configurable kobo fee schedules, server invoices/waivers, PSP adapter (sandbox), HMAC webhook + replay guard, balanced immutable ledger, reconciliation, Maker/Checker refunds.
- Phase 5 (5 Workspaces, Comms & Exports): M10 privacy-safe email/SMS/in-app + DLQ; M11 5 bootstrap endpoints, k-suppressed aggregates, FR-050 clinical unlock, dual-checked async exports; M12 support/appeals, CAPA, Break-Glass; accessible responsive UI across the 50 screens.
- Phase 6 (Hardening & Gate A): Full TC-SEC, TC-ACC (+ manual keyboard/SR checklist), k6 TC-PERF-01..07 on 10k synthetic cohort (with X-Ally-Env abort guard), OWASP baseline, DR restore drill evidence.

STEP 5 — TESTS & DOCUMENTATION ALONGSIDE EVERY CHANGE:
- Write automated tests in the SAME PR/turn as every feature: Vitest unit/domain, Testcontainers PG/Redis integration (RLS pool reset, booking races, webhook replay, append-only blocks), Supertest/OpenAPI contract checks, TC-DOM/TC-FIN/TC-SEC suites, Playwright E2E + axe-core a11y (TC-ACC) for UI changes.
- Update relevant Markdown docs, API spec, schema dictionary, and record any structural trade-off as a new ADR (ADR-013+) in docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md — NEVER silently overwrite APPROVED ADRs.
- Never silently weaken a security check, RLS policy, contrast requirement, or failing test to make CI pass.

BEGIN NOW with Step 1 and Step 2 ONLY. Do NOT write application code until I confirm Phase 0 approvals and give the explicit go-ahead for Phase 1.
```
