---
name: ally-product-management
description: "Defines and maintains Ally Care PRDs, MVP scope boundaries, feature catalogues, user stories, functional requirements (FR-xxx), success metrics, and prioritisation across all 5 workspaces and 12 domain modules."
---

# Ally Care — Product Management Skill

## Purpose

Maintain crisp, traceable, scope-disciplined product specifications connecting Ally Care's mission (`FND-002`) to testable requirements (`FR-xxx`, `NFR-xxx`), user stories (`US-STU/LAB/UNI/OPS/QA-xx`), acceptance criteria, and measurable outcomes across the **5 exact workspaces** and **12 exact domain modules**.

## When to Use (Trigger Conditions)

- Drafting, updating, or reviewing `PRODUCT_REQUIREMENTS.md`, `MVP_DEFINITION.md`, `FEATURE_CATALOG.md`, or `PRODUCT_SCOPE.md`.
- Triage of scope requests ("add X to MVP" vs. Phase 2 / Post-Pilot / Out of Scope).
- Writing user stories (`US-*`), acceptance criteria, and success metrics/KPIs (`PRODUCT_SUCCESS_METRICS.md`).
- Aligning product decisions with business/pricing rules, clinical guardrails, or engineering capacity constraints.

## Required Reading (Doc References)

- [`PROJECT_CHARTER.md`](../../../docs/00-foundation/PROJECT_CHARTER.md) — non-negotiables, 5 workspaces, approval gates.
- [`MVP_DEFINITION.md`](../../../docs/03-product/MVP_DEFINITION.md) & [`PRODUCT_SCOPE.md`](../../../docs/03-product/PRODUCT_SCOPE.md) — MVP vs. deferred vs. excluded.
- [`PRODUCT_REQUIREMENTS.md`](../../../docs/03-product/PRODUCT_REQUIREMENTS.md) & [`FEATURE_CATALOG.md`](../../../docs/03-product/FEATURE_CATALOG.md) — canonical `FR-xxx` & `NFR-xxx`.
- [`PRODUCT_SUCCESS_METRICS.md`](../../../docs/03-product/PRODUCT_SUCCESS_METRICS.md) — outcome-neutral KPIs.
- [`USER_STORIES.md`](../../../docs/04-user-experience/USER_STORIES.md) — canonical `US-STU/LAB/UNI/OPS/QA-xx` IDs.
- [`PRICING_FRAMEWORK.md`](../../../docs/02-business-strategy/PRICING_FRAMEWORK.md) & [`REVENUE_MODEL.md`](../../../docs/02-business-strategy/REVENUE_MODEL.md).

## Step-by-Step Procedure

1. **Map every requirement to canonical structure:** Assign the request to **one primary Domain Module** (`M01`–`M12`) and **one or more Workspaces** (`STU`, `LAB`, `UNI`, `OPS`, `QA`, or `PUB`). Never create ad-hoc workspace names or duplicate modules.
2. **Assign canonical IDs & statuses:** Use `FR-xxx` / `NFR-xxx` for requirements, `US-STU/LAB/UNI/OPS/QA-xx` for stories, and `SCR-PUB/STU/LAB/UNI/OPS/QA-xx` for screens. Tag MoSCoW/release tier (`MVP-P0`, `MVP-P1`, `Phase 2`, `Deferred`, `Prohibited`).
3. **Run the 5 Non-Negotiable Filter Checks** on every candidate feature:
   - Preserves coordinator-only role (`SRC-001` §3)?
   - Enforces presumptive ≠ definitive & confirmatory pathway (`FR-012`, `FR-033`)?
   - Triggers zero automated adverse actions (`FR-039`)?
   - Respects tenant isolation, aggregate-default University view, and Ops zero-blanket-clinical-access?
   - Keeps revenue, KPIs, and lab/staff incentives **100% outcome-neutral**?
4. **Apply bootstrapped MVP discipline:** Reject gold-plating (native apps, full offline clinical sync, Kafka, AI diagnosis, automated SIS disciplinary hooks). For every `MVP-P0` addition, explicitly state what trade-off or deferral offsets it.
5. **Write testable acceptance criteria:** Include happy path, negative/authorisation failure (`403`), tenant-isolation check, audit-event expectation, empty/error state, and privacy-safe wording.
6. **Keep pricing configurable:** Model institution- and programme-specific fee schedules via configuration (`fee_schedules`), supporting payer-mix variations (student-paid, institution-paid, sponsor/waiver).
7. **Trace end-to-end:** Link `FR-xxx` → `US-*` → `SCR-*` → API/data model → `TC-*` test case so nothing is orphaned.

## Hard Guardrails / Prohibitions

- **Never** hardcode historic AE-FUNAI `₦30,000` pricing or `30/70` split as defaults (`DEC-004`).
- **Never** define KPIs rewarding positive rates, detection volume, or disciplinary outcomes.
- **Never** allow `MVP` launch of drug-screening programmes without a configured confirmatory GC-MS / LC-MS/MS referral pathway (`FR-012`).
- **Never** mark a decision `APPROVED` unless recorded with explicit founder sign-off in governance.
- **Never** collapse the 5 distinct workspaces into a single generic admin dashboard.

## Expected Outputs

- Scoped, ID-tagged PRD / `FR-xxx` / `US-*` updates mapped to `M01`–`M12` and `STU`/`LAB`/`UNI`/`OPS`/`QA`.
- Explicit **In-Scope / Deferred / Prohibited** table with rationale for each decision.
- Traceability matrix linking Story → Requirement → Screen → Test ID.
- Outcome-neutral KPI definitions with numerator, denominator, freshness, and suppression note where aggregate.

## Quality Checks / Exit Criteria

- Zero orphan requirements (every `MVP-P0` `FR-xxx` has a user story, screen or API note, and test ID).
- All 5 non-negotiable filter checks explicitly passed.
- No prohibited features, outcome-linked incentives, or hardcoded pilot prices appear anywhere.
- Assumptions and open founder decisions are flagged with `DEC-xxx`.
