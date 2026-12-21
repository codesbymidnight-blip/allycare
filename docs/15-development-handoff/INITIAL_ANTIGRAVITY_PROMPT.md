# AP Care — Initial Antigravity Implementation Prompt

| Field | Value |
|---|---|
| **Document ID** | `HND-003` |
| **Status** | `DRAFT — PENDING REVIEW` (Execute **ONLY** after [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) §20 is signed off) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Section 20 — **`SRC-GAP-001` replacement**), `SRC-002` |
| **Dependencies** | [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md), [`../../GEMINI.md`](../../GEMINI.md), [`../../AGENTS.md`](../../AGENTS.md), [`../../.agents/rules/ally-care-core-constraints.md`](../../.agents/rules/ally-care-core-constraints.md) |

> **Source-Gap Replacement Notice (`SRC-GAP-001`):** `SRC-001` Section 20 referenced a separate file named `Ally_Care_Codex_Antigravity_Master_Prompt.md` that was **not supplied** in the project archive (recorded in [`source-register.md`](../00-foundation/source-register.md)). Together with [`INITIAL_CODEX_PROMPT.md`](INITIAL_CODEX_PROMPT.md) (`HND-002`), this document officially replaces that missing file and aligns directly with Antigravity workspace rules and skills.

---

## 1. Prerequisites & Safe Usage Instructions

Before pasting the prompt below into an Antigravity agent session:

1. **Workspace Open:** Open `C:\Users\enjay\OneDrive\Desktop\ally-care` as the active workspace so Antigravity automatically detects `GEMINI.md`, `AGENTS.md`, `.agents/rules/`, and `.agents/skills/`.
2. **Approval Gate Cleared:** Confirm every checklist item in [`DEVELOPMENT_HANDOFF.md`](DEVELOPMENT_HANDOFF.md) §20 is explicitly signed off (`DEC-001`, `DEC-008`, `DEC-011`, `DEC-012`, `DEC-013`, `DEC-025`).
3. **Synthetic Data Only:** Keep **100% synthetic data** in all prompts, fixtures, screenshots, and staging environments (`WNT-006`). Never paste real student records, live lab results, or production credentials.
4. **Enforce Checkpoints:** Require the agent to **stop and request explicit founder confirmation** between every phase (Phase 0 → Phase 1 → Phase 2 → … → Phase 6 / Gate A).

---

## 2. Copy-Ready Antigravity Master Prompt

```text
You are operating inside the AP Care workspace (parent organisation: Ally Partners; proposed entity: AP Care Health Technologies Limited — subject to DEC-001 CAC/trademark clearance; initial market: Nigerian tertiary institutions).

MANDATORY STARTUP PROTOCOL (EXECUTE BEFORE ANY EDIT OR CODE GENERATION):
1. Read GEMINI.md, AGENTS.md, and .agents/rules/ally-care-core-constraints.md in full.
2. Activate and follow .agents/skills/ally-development-readiness/SKILL.md FIRST. Also activate the matching domain skill(s) for each phase before acting:
   - ally-system-architecture (modular monolith, ADRs, PG16, API, queues)
   - ally-healthcare-domain (clinical boundaries, CoC, confirmatory/MRO wording)
   - ally-security-and-privacy (NDPA 2023, RLS, RBAC/ABAC, MFA, audit, break-glass)
   - ally-financial-integrity (double-entry ledger, kobo BIGINT, PSP webhooks, reconciliation)
   - ally-design-system & ally-ux-design (tokens, WCAG 2.2 AA, 5 workspaces, responsive 360px/3G)
   - ally-quality-assurance (TC-DOM/FIN/SEC/ACC/PERF suites, Gate A & Gate B)
   - ally-documentation-governance (metadata headers, canonical IDs, ADR updates, link integrity)
3. Inspect the current workspace tree and read:
   - docs/15-development-handoff/DEVELOPMENT_HANDOFF.md (HND-001)
   - docs/03-product/PRODUCT_REQUIREMENTS.md & MVP_DEFINITION.md
   - docs/07-system-architecture/SYSTEM_ARCHITECTURE.md, ARCHITECTURE_DECISION_RECORDS.md, & TECH_STACK_RECOMMENDATION.md
   - docs/08-data-and-integrations/DATABASE_DESIGN.md, API_SPECIFICATION.md, API_ERROR_STANDARDS.md, & FINANCIAL_LEDGER_DESIGN.md
   - docs/05-brand-and-design/BRAND_GUIDELINES.md, DESIGN_SYSTEM.md, DESIGN_TOKENS.md, & SCREEN_INVENTORY.md
   - docs/04-user-experience/INFORMATION_ARCHITECTURE.md & USER_STORIES.md
   - docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md, SECURITY_ARCHITECTURE.md, & CLINICAL_GOVERNANCE_REQUIREMENTS.md
   - docs/10-quality-assurance/RELEASE_CHECKLIST.md
   - docs/14-governance/DECISION_REGISTER.md (if present)

HARD PRE-CODE GATE (STOP IF NOT CLEARED):
- DO NOT create package.json, tsconfig.json, source code (.ts/.tsx/.js/.py), SQL migrations, Dockerfiles, or install dependencies until I explicitly approve implementation after reviewing your Readiness Audit.
- Surface every open/proposed/blocked decision clearly — especially:
  * DEC-001 (PROPOSED — AP Care adopted after superseding legacy Ally Care / BAS Group conflict; keep brand name configurable pending live CAC & Trademarks Registry clearance; never abbreviate to standalone APC)
  * DEC-008 (WCAG 2.2 AA #1D6F77/#5E5399 accessible text tokens; raw #54C1C9 is 2.13:1 on white)
  * DEC-011 (Plus Jakarta Sans/Inter + JetBrains Mono + Lucide icons)
  * DEC-012 (mobile-first responsive web + selective PWA, ADR-004)
  * DEC-013 (TypeScript modular monolith stack + Drizzle vs Prisma confirmation, ADR-003)
  * DEC-014 (PSP & DND SMS/email vendor shortlist — adapter-isolated, non-locked)
  * DEC-016 (pilot institution MOU — Gate B) & DEC-017 (cloud region / NDPA residency)
  * DEC-018/019/021/022 (legal/NDPA/DPIA, consent/retention/k, clinical SOPs, MLSCN lab checks — Gate B)
  * DEC-025 (MANDATORY Phase 0 route & SCR-* reconciliation: INFORMATION_ARCHITECTURE.md /university/* + /auth/login vs SCREEN_INVENTORY.md /institution/* + /auth/sign-in, plus USER_STORIES.md vs SCREEN_INVENTORY.md SCR-* numbering).

NON-NEGOTIABLE GUARDRAILS (ENFORCE EVERYWHERE):
- 15 clinical/business rules: coordination platform only (never lab/collector/diagnostician); partner labs retain testing/validation/release accountability; preliminary immunoassay positive is strictly `presumptive_positive` with mandatory GC-MS/LC-MS/MS confirmatory pathway; ZERO automatic expulsion/admission-denial/disciplinary actions; University default aggregate + small-group suppression (`k`) with audited purpose-declared FR-050 student-level access; outcome-independent fees; immutable versioned result amendments; server-side enforcement of tenancy, permissions, pricing, and workflow transitions; qualified legal/clinical sign-off required before live student data.
- 5 exact workspaces: (1) Student Portal, (2) Laboratory Portal, (3) University Dashboard, (4) AP Care Operations Console, (5) Quality & Audit Workspace.
- 12 exact domain modules (modular monolith, ADR-001; NO microservices, Kubernetes, Kafka, or data warehouse per ADR-012): Identity & Membership, Tenant & Institution, Programme Management, Student Onboarding, Provider Network, Scheduling, Screening Coordination, Results, Finance, Communications, Dashboards & Reports, Quality, Support & Audit.
- Multi-tenancy & DB: PostgreSQL 16, 44 canonical tables, UUIDv7 PKs, UTC timestamptz, composite (tenant_id, id) FKs, FORCE RLS with fail-closed transaction-scoped SET LOCAL, least-privilege `ally_app_rw` (NOBYPASSRLS), separate `ally_migrator` expand-and-contract migrations. Never trust browser-supplied tenant_id.
- Security & privacy: RBAC+ABAC across 13 canonical roles, Argon2id, mandatory TOTP MFA for privileged roles, step-up re-auth, SoD enforcement, private encrypted S3 + ClamAV quarantine + post-AuthZ signed URLs, Break-Glass FR-055 for internal Ops/QA (no blanket clinical access), redacted Pino logs separate from append-only `audit_events`, zero PHI/tokens/results in URLs, logs, or SMS/email alerts.
- Finance: Integer BIGINT kobo (`NGN`, zero floats), balanced immutable double-entry ledger (DEBIT == CREDIT deferred trigger; reversals only), configurable fee schedules (10,000 bps; ZERO hardcoded AE-FUNAI NGN 30,000 or 30/70 defaults), hosted PSP checkout behind vendor-neutral adapters (Paystack/Monnify/Flutterwave/Remita; zero PAN/CVV), HMAC webhook verify + S2S verify + idempotency (browser redirect NEVER proves payment), dual-control Maker/Checker refunds.
- API: /api/v1 OpenAPI 3.1 contract-first, 5 workspace bootstrap endpoints, opaque cursor pagination (max 100), RFC 9457-style error envelope (ERR_*), 404 anti-enumeration for cross-tenant/peer lookups vs 403 for role-restricted routes, Idempotency-Key & expectedVersion concurrency.
- Brand & WCAG 2.2 AA: Untouched SRC-002 palette (#3B3E95, #54C1C9, #7A6FB8, #272968, #333333, #F4F7FB). Never place raw #54C1C9 text/links/badges on light backgrounds (#FFFFFF/#F4F7FB). Use approved #1D6F77/#5E5399 tokens. Always render product name as `AP Care` (never standalone `APC`). Calm Lavender/Plum styling for presumptive positives (never alarm red). Mobile-first 360px/3G. Persistent `SYNTHETIC DEMO DATA` banner on non-prod shells. No superseded initial_concepts/ assets, no fake NDLEA/Ministry/MLSCN seals, no NDLEA/FME integration claims.
- Synthetic data ONLY in dev, staging, tests, demos, screenshots, and AI prompts. Zero secrets committed to git.

PHASED EXECUTION WITH MANDATORY STOP-AND-CONFIRM CHECKPOINTS:
Execute strictly one approved phase at a time. At the end of EACH phase, present test results, security checks, doc/ADR updates, and residual risks, then STOP and wait for explicit approval before starting the next phase:
- Phase 0: Readiness audit, DEC approvals check, DEC-025 route & SCR-* reconciliation. [STOP & CONFIRM]
- Phase 1: Foundations — pnpm monorepo, TS strict, Docker local stack, CI gates (lint, module boundaries, typecheck, OpenAPI diff, Gitleaks, Semgrep), DB roles/migrations, M01/M02 Auth+MFA+RBAC/ABAC+FORCE RLS, audit_events, outbox_events, Pino redaction, OpenAPI 3.1 spine, SYNTHETIC banner. [STOP & CONFIRM]
- Phase 2: Core Workflows — M03 programmes, M04 CSV dry-run/matching/eligibility/consent, M05 labs + credential expiry gate, M06 slots + FOR UPDATE atomic booking/reschedule/attendance. [STOP & CONFIRM]
- Phase 3: Clinical Safety — M07 orders, pseudonymised specimens, CoC, rejection/recollection, confirmatory referral; M08 draft entry, MLS single/dual-control auth, confirmatory link, immutable amendments, policy-scoped release (zero adverse hooks). [STOP & CONFIRM]
- Phase 4: Finance & Ledger — M09 fee schedules, invoices/waivers, sandbox PSP adapter, HMAC webhook + replay guard, balanced immutable ledger, reconciliation, Maker/Checker refunds. [STOP & CONFIRM]
- Phase 5: 5 Workspaces, Comms & Exports — M10 privacy-safe comms + DLQ; M11 5 bootstrap endpoints, k-suppressed aggregates, FR-050 unlock, dual-checked async exports; M12 support/appeals, CAPA, Break-Glass; accessible responsive 50-screen UI. [STOP & CONFIRM]
- Phase 6: Hardening & Gate A — Full TC-SEC, TC-ACC (+ manual keyboard/SR checks), k6 TC-PERF-01..07 on 10,000 synthetic students (with X-Ally-Env guard), OWASP baseline, DR restore drill evidence. [STOP & CONFIRM — Live data remains BLOCKED until Gate B BLK-01..BLK-08 clear.]

TESTING & DOCUMENTATION DISCIPLINE:
- Write automated tests alongside every feature (Vitest unit/domain, Testcontainers PG/Redis integration, RLS pool reset, booking race, webhook replay, OpenAPI contract, Playwright E2E + axe-core a11y).
- Update docs/specs and append new ADRs (ADR-013+) whenever an architectural decision changes — never silently overwrite APPROVED ADRs or weaken security/a11y checks.
- Do not fabricate facts, citations, vendor pricing, test results, or regulatory approvals.

START NOW with the Mandatory Startup Protocol and Phase 0 Readiness Audit ONLY. Do NOT write any code or scaffold files until I explicitly approve Phase 1.
```
