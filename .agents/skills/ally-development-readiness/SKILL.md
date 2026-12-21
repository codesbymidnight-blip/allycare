---
name: ally-development-readiness
description: "Runs Gate A (pre-development handoff) and Gate B (pre-live student data) readiness audits for Ally Care, verifying open decisions, legal/clinical/MLSCN gates, doc completeness, and safe agent handoff prompts."
---

# Ally Care — Development Readiness & Gate Review Skill

## Purpose

Act as the disciplined **go / no-go gatekeeper** ensuring Ally Care **never** starts application coding prematurely (missing Gate A founder/architecture/naming sign-offs) and **never** processes live Nigerian student health data without full legal, clinical, MLSCN, financial, and security sign-off (Gate B).

## When to Use (Trigger Conditions)

- Checking whether the repository is ready to transition from **Phase 1 (Pre-Development Documentation)** to **Phase 2 (Implementation Scaffolding — Gate A)**.
- Auditing pre-pilot readiness before onboarding real Nigerian tertiary institutions or students (**Gate B**).
- Preparing structured founder sign-off briefings or reviewing Codex / Antigravity implementation handoff prompts.
- Performing milestone completeness audits across `docs/00`–`docs/15`, `AGENTS.md`, `GEMINI.md`, and `.agents/`.

## Required Reading (Doc References)

- [`PROJECT_CHARTER.md`](../../../docs/00-foundation/PROJECT_CHARTER.md) §6–§7 — Gate A & Gate B definitions.
- [`source-register.md`](../../../docs/00-foundation/source-register.md) — baseline gaps & conflicts (`SRC-GAP-001`–`002`, `SRC-CONFLICT-001`).
- [`NAME_AND_TRADEMARK_RISK.md`](../../../docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) — `DEC-001` (`BLOCKED`).
- [`TECH_STACK_RECOMMENDATION.md`](../../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md) (`DEC-013`) & [`ARCHITECTURE_DECISION_RECORDS.md`](../../../docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) (`ADR-001`–`ADR-012`).
- [`BRAND_GUIDELINES.md`](../../../docs/05-brand-and-design/BRAND_GUIDELINES.md) (`DEC-008`–`DEC-011`) & [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../../docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md).
- [`FINANCIAL_LEDGER_DESIGN.md`](../../../docs/08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md) (`FIN-001`) & [`RELEASE_CHECKLIST.md`](../../../docs/10-quality-assurance/RELEASE_CHECKLIST.md).
- [`OPERATIONAL_PLAYBOOK.md`](../../../docs/11-operations/OPERATIONAL_PLAYBOOK.md), [`INSTITUTION_ONBOARDING.md`](../../../docs/11-operations/INSTITUTION_ONBOARDING.md), & [`LABORATORY_ONBOARDING.md`](../../../docs/11-operations/LABORATORY_ONBOARDING.md).

## Step-by-Step Procedure

1. **Audit repository stage hygiene:** Confirm zero stray application code (`.ts`, `.tsx`, `.js`, `.py`, executable `.sql` migrations, `Dockerfile`), zero `package.json` / `tsconfig.json`, zero `node_modules`, and zero real PII/PHI or secrets anywhere in git.
2. **Run Gate A Checklist (Before First Line of Application Code):**
   - [ ] `DEC-001` naming/trademark posture acknowledged by founder (IP counsel search queued or alternative working name approved — no final brand lock-in without clearance!).
   - [ ] MVP scope (`MVP_DEFINITION.md`) & 5-workspace / 12-module boundaries formally `APPROVED`.
   - [ ] `ADR-001`–`ADR-012` and `DEC-013` stack (`Next.js`, `NestJS/Fastify`, `PG16`, `Drizzle` vs `Prisma`, `Redis/BullMQ`, `S3+ClamAV`) formally `APPROVED`.
   - [ ] Design-system decisions `DEC-008` (accessible teal `#1D6F77` / lavender `#5E5399` tokens), `DEC-009` (vector master remediation plan), `DEC-010` (tagline), `DEC-011` (typography) reviewed.
   - [ ] OpenAPI-first workflow, repo structure, CI gates (`lint`, `typecheck`, `gitleaks`, `semgrep`, `vitest`, `playwright`), and `SYNTHETIC` fixture rules agreed.
   - [ ] Explicit written founder approval granted to unlock Phase 2 coding.
3. **Run Gate B Checklist (Before ANY Live Student Data or Pilot Launch):**
   - [ ] Qualified Nigerian legal & NDPA 2023 / NDPC GAID review complete: lawful basis, minor (<18) rules, privacy notices, controller/processor DPAs, DPIA, cross-border residency (`DEC-017`).
   - [ ] Qualified clinical/laboratory governance sign-off: screening SOPs, cutoffs, confirmatory GC-MS / LC-MS/MS referral contracts, MRO policy (`CLIN-OPEN-01`), result release, appeals/dispute policy (`FR-053`), counselling signposting.
   - [ ] MLSCN verification & EQA evidence confirmed for every launch partner laboratory (`FR-022`).
   - [ ] Written Nigerian Chartered Accountant / Tax Practitioner sign-off on ledger accounting, VAT, WHT, and ring-fenced settlement flows (`FIN-001`).
   - [ ] Written pilot-institution MOU/contract & approved configurable `fee_schedules` (zero hardcoded AE-FUNAI prices).
   - [ ] Executed security & resilience evidence: `TC-SEC-01`–`10` green, payment webhook replay/idempotency green, external pentest remediated, backup/PITR restore drill executed, `k6` load test evidence against provisional `500`-session target, `TC-ACC` WCAG 2.2 AA audit complete.
   - [ ] Operational readiness: incident-response dry run, support SLAs, manual reconciliation runbook, and maker-checker settlement controls active.
4. **Emit an unambiguous verdict:** Output **`READY`**, **`CONDITIONALLY READY (WITH EXPLICIT BLOCKERS)`**, or **`NO-GO / BLOCKED`** — never blur open blockers into vague "mostly ready" statements.
5. **Prepare safe Phase 2 handoff prompt (only when requested):** Point coding agents strictly to approved specs, `AGENTS.md`, `.agents/skills/`, synthetic-data seeding rules, and vertical-slice milestone ordering (e.g., Auth/Tenancy/RLS vertical slice before UI polish).

## Hard Guardrails / Prohibitions

- **Never** authorise starting application code without explicit founder Gate A sign-off.
- **Never** authorise live student data processing without ALL Gate B legal, clinical, MLSCN, financial, and security sign-offs.
- **Never** mark a gate `PASS` based on drafted documents alone where **executed evidence** or **external professional sign-off** is required.
- **Never** bypass `DEC-001` naming/trademark risk or recommend domain/app-store/print lock-in before IP clearance.
- **Never** create `package.json`, source files, or install packages during a readiness audit.

## Expected Outputs

- Gate A & Gate B Readiness Scorecard (`PASS` / `OPEN` / `BLOCKED` / `NOT APPLICABLE YET`) citing exact artefact, owner, and evidence required.
- Prioritised Blocker & Remediation Plan (owner, dependency, estimated critical-path impact — no invented calendar dates!).
- Unambiguous **`GO / CONDITIONAL / NO-GO`** recommendation.

## Quality Checks / Exit Criteria

- Repository hygiene scan confirms documentation-only posture and zero leaked secrets/PII.
- Every single `Gate A` and `Gate B` criterion carries a verified status — zero silent omissions.
- `DEC-001`, `DEC-017`, `CLIN-OPEN-01`, `FIN-001`, MLSCN verification, and security-test evidence are all explicitly accounted for.
- No fake sign-offs or premature `"production-ready"` claims appear anywhere.
