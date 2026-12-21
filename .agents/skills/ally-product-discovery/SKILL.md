---
name: ally-product-discovery
description: "Guides structured product discovery, problem framing, pilot-institution validation, assumption mapping, and stakeholder alignment for Ally Care before building features or entering new screening programmes."
---

# Ally Care — Product Discovery Skill

## Purpose

Enable structured, evidence-based product discovery for **Ally Care** (parent: Ally Partners; working name subject to `DEC-001`) so every proposed feature, workflow, or new programme type solves a validated problem for Nigerian tertiary institutions, students, and independent MLSCN-verified partner laboratories — without violating Ally Care's coordinator-only boundaries.

## When to Use (Trigger Conditions)

- Evaluating a new institution archetype (NUC university, NBTE polytechnic, NCCE college of education) or pilot site.
- Assessing expansion beyond drug-screening coordination into general wellness, infectious disease, occupational, or pre-employment screening.
- Stress-testing unvalidated product assumptions (consent flows, student payment burden, confirmatory referral logistics, campus health-centre counselling handoffs).
- Translating stakeholder interview notes or pilot workshops into hypotheses, open decisions (`DEC-xxx`), and risks (`RSK-xxx`).

## Required Reading (Doc References)

- [`PROJECT_CHARTER.md`](../../../docs/00-foundation/PROJECT_CHARTER.md) — mandate, boundaries, 5 workspaces, approval gates.
- [`source-register.md`](../../../docs/00-foundation/source-register.md) — source hierarchy and known gaps (`SRC-GAP-*`, `SRC-CONFLICT-*`).
- [`PRODUCT_VISION.md`](../../../docs/03-product/PRODUCT_VISION.md) & [`PRODUCT_STRATEGY.md`](../../../docs/03-product/PRODUCT_STRATEGY.md) — multi-programme direction.
- [`BUSINESS_OPERATING_MODEL.md`](../../../docs/02-business-strategy/BUSINESS_OPERATING_MODEL.md) & [`VALUE_PROPOSITION.md`](../../../docs/02-business-strategy/VALUE_PROPOSITION.md) — operating separation.
- [`USER_PERSONAS.md`](../../../docs/04-user-experience/USER_PERSONAS.md) — institutional, student, lab, ops, and QA needs.
- [`NAME_AND_TRADEMARK_RISK.md`](../../../docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) — active `DEC-001` blocker.

## Step-by-Step Procedure

1. **Frame the problem neutrally:** State the actor (Student, Partner Lab, University Admin/Medical Unit, Ally Care Ops, QA/Audit), context, current friction, and measurable harm of inaction. Separate symptoms from root causes.
2. **Boundary check (`SRC-001` §3):** Confirm the opportunity keeps Ally Care strictly a **coordination platform** — never owning labs, collecting specimens, diagnosing, or triggering punitive institutional actions.
3. **Classify evidence:** Tag every claim strictly as:
   - `VERIFIED FACT` (anchored to `SRC-001`, `SRC-002`, or `EXT-xxx`),
   - `ASSUMPTION / HYPOTHESIS` (requires pilot validation), or
   - `OPEN DECISION` (assigned a `DEC-xxx` entry).
4. **Map stakeholder incentives & resistance:** Explicitly surface objections from students (privacy, stigma, cost, fairness), academic unions/associations (policy resistance, due process), partner labs (turnaround, payout trust, reagent cost, accreditation), and university management (reputation, procurement, data control).
5. **Define minimal validation experiments:** Design low-cost, zero-code discovery tests (structured interviews, workflow walkthroughs, paper/prototype usability checks with **synthetic data**, MOUs/policy reviews) with clear pass/fail thresholds.
6. **Check programme configurability:** Verify whether the discovery fits Ally Care's **12 domain modules** and multi-programme engine (`Programme Management`) rather than creating hard-coded, single-institution hacks.
7. **Capture downstream outputs:** Record risks (`RSK-xxx`), open questions (`DEC-xxx`), and recommended MVP impact (`In`, `Deferred`, `Out`).

## Hard Guardrails / Prohibitions

- **Never** treat anecdotal stakeholder opinions or historic AE-FUNAI proposals (`₦30,000`, `30/70` split) as national benchmarks (`DEC-004`).
- **Never** assume a federal NDLEA / Federal Ministry of Education drug-testing mandate guarantees adoption or implies endorsement/portal integration.
- **Never** ingest real student names, matric numbers, or screening records during discovery interviews or AI-assisted synthesis — use anonymised/synthetic notes only.
- **Never** propose features that automate expulsion, admission denial, clearance blocking, or disciplinary referrals.
- **Never** recommend building software code during pre-development discovery.

## Expected Outputs

- Structured Discovery Brief (Problem Statement, Evidence Table, Stakeholder Tension Map, Boundary Check).
- Prioritised Assumption & Validation Plan (riskiest assumption first, falsifiable test, owner, timeline).
- Delta list of candidate `DEC-xxx` decisions, `RSK-xxx` risks, and `FR-xxx` candidates for PM triage.

## Quality Checks / Exit Criteria

- Every factual assertion carries a source ID (`SRC-001`, `SRC-002`, `EXT-xxx`) or is explicitly marked `ASSUMPTION`.
- Coordinator-only boundary, student welfare safeguards, and non-punitive framing are explicitly verified.
- Proposed experiments require **zero live student PHI** and **zero production code**.
- Clear `GO / PIVOT / DEFER` recommendation states exactly what evidence is needed next.
