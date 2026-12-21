---
name: ally-ux-design
description: "Designs dignified, non-stigmatising, mobile-first UX flows, information architecture, user journeys, screen specifications (SCR-*), and workflow state machines across Ally Care's 5 distinct workspaces."
---

# Ally Care — UX Design Skill

## Purpose

Design clear, calm, accessible, privacy-protective user experiences for Nigerian tertiary students, credentialed lab professionals, university administrators/medical units, Ally Care ops staff, and QA/audit reviewers — optimised for **budget Android phones on 3G/4G networks** and zero stigma during sensitive healthcare workflows.

## When to Use (Trigger Conditions)

- Designing or revising information architecture (`INFORMATION_ARCHITECTURE.md`), navigation maps, or screen specs (`SCR-PUB/STU/LAB/UNI/OPS/QA-xx`).
- Mapping end-to-end journeys (onboarding, consent, booking, payment, check-in, chain of custody, preliminary → confirmatory → MRO → release, amendment, refund, break-glass, dispute/appeal).
- Defining empty, loading, offline/poor-network, validation-error, permission-denied (`403`), and small-group-suppressed UI states.
- Reviewing microcopy, status labels, confirmation modals, or SMS/email/push portal alerts for dignity and privacy safety.

## Required Reading (Doc References)

- [`USER_PERSONAS.md`](../../../docs/04-user-experience/USER_PERSONAS.md) & [`USER_JOURNEYS.md`](../../../docs/04-user-experience/USER_JOURNEYS.md).
- [`INFORMATION_ARCHITECTURE.md`](../../../docs/04-user-experience/INFORMATION_ARCHITECTURE.md) — 5-workspace route shells.
- [`WORKFLOW_SPECIFICATIONS.md`](../../../docs/04-user-experience/WORKFLOW_SPECIFICATIONS.md) — canonical state machines.
- [`SCREEN_INVENTORY.md`](../../../docs/05-brand-and-design/SCREEN_INVENTORY.md) — canonical `SCR-*` catalogue.
- [`RESPONSIVE_DESIGN.md`](../../../docs/05-brand-and-design/RESPONSIVE_DESIGN.md) & [`ACCESSIBILITY_GUIDELINES.md`](../../../docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md).
- [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../../docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) §6 — stigma-free wording rules.

## Step-by-Step Procedure

1. **Confirm workspace context & role boundary:** Anchor every flow to one exact workspace (`PUB`, `STU`, `LAB`, `UNI`, `OPS`, or `QA`) and verify the user sees **only** data authorised for their active tenant/assignment/purpose.
2. **Design for Nigerian real-world constraints:**
   - **Student Portal (`STU`):** Mobile-first (`360px` baseline), low-bandwidth payload, thumb-friendly `≥44×44px` touch targets, resilient form recovery on dropped 3G connections, explicit idempotent submit feedback for payments/bookings (never double-charge!).
   - **Laboratory Portal (`LAB`):** Fast keyboard-driven accessioning/queue scanning on desktop/tablet, unambiguous specimen ID (`pseudonymised` barcode — never student name on sample label!), clear distinction between preliminary vs. confirmatory entry, dual-step confirmation on result authorisation and amendment.
   - **University Dashboard (`UNI`):** Aggregate KPIs by default with visible denominator (`n = …`), time window, `last_updated_at`, and explicit neutral explanation for suppressed small groups (`< k`). Student-level lookup gated behind a calm **purpose-justification modal** noting audit logging.
   - **Ops Console (`OPS`):** Operational queues, provider readiness, ledgers, tickets — visibly showing `"Clinical values hidden — Break-Glass required"` rather than empty/broken blanks.
   - **Quality & Audit Workspace (`QA`):** Immutable timelines, before/after amendment diffs, credential expiry trackers, CAPA queues, break-glass review inbox.
3. **Specify all 7 UI states per screen:** (1) Default/populated, (2) Loading skeleton, (3) Empty state with clear next action, (4) Error/timeout with safe retry (never silent failure), (5) Validation error inline (`aria-describedby`), (6) Permission denied / unassigned (`403`), (7) Offline / degraded banner (zero stale clinical caching!).
4. **Enforce stigma-free, privacy-safe copy:**
   - Replace alarm language with calm guidance (e.g., **`Presumptive Positive — Confirmatory Lab Testing Required`** + plain-English cross-reactivity note).
   - Pair every released non-negative student result with verified campus Health Centre / Counselling signposting and confidential dispute/appeal steps (`FR-053`).
   - Draft SMS/email/push text strictly as portal-login prompts — **zero analytes, zero outcomes**.
5. **Embed trust & visual honesty cues:** Render persistent **`SYNTHETIC DEMO DATA`** badges on non-production previews. Include Mermaid `flowchart TD` or `stateDiagram-v2` diagrams for multi-step flows (quoting labels with parentheses/brackets).
6. **Check keyboard & screen-reader flows:** Tab order, focus return after modals/drawers, live regions for async updates, no colour-only status indicators.

## Hard Guardrails / Prohibitions

- **Never** design alarm-red badges, skull/warning sirens, `"FAILED"`, `"POSITIVE"` (on preliminary), `"DIRTY"`, `"CLEAN"`, `"ADDICT"`, or `"REJECTED STUDENT"` UI patterns.
- **Never** place student names, matric numbers, analytes, or result codes in URL paths, page `<title>` tags, browser notifications, or lock-screen SMS previews.
- **Never** design a workflow that lets University admins browse individual student results directly from an aggregate dashboard chart click without explicit role + documented purpose + audit prompt.
- **Never** fabricate fake testimonials, fake NDLEA/MLSCN/university seals, or unlabelled mock data in UI flows.
- **Never** skip explicit confirmation and reason-code capture on irreversible clinical authorisation, amendment, refund, or break-glass actions.

## Expected Outputs

- Complete UX Flow / Screen Specification keyed by `SCR-*` ID (purpose, role gate, layout zones, field list, microcopy, all 7 states, accessibility notes).
- Mermaid workflow/state diagram (`flowchart` / `stateDiagram-v2`) matching [`WORKFLOW_SPECIFICATIONS.md`](../../../docs/04-user-experience/WORKFLOW_SPECIFICATIONS.md).
- Mobile (`360px`) + Desktop (`1280px+`) responsive adaptation notes.

## Quality Checks / Exit Criteria

- Every `SCR-*` links back to valid `US-*` and `FR-xxx` IDs.
- All 7 UI states documented; zero dead-end screens or ambiguous error messages.
- Stigma-free wording verified against [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../../docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) §6.
- Payment/booking flows prevent accidental double-submission and explain pending verification clearly.
- Zero raw PHI exposed in URLs, notifications, or unpermitted workspace views.
