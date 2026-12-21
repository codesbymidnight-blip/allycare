# Ally Care — Release & Rollout Strategy

| Field | Value |
|---|---|
| **Document ID** | `RDM-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Tech Lead, QA Lead & Operations Lead |
| **Source References** | `SRC-001` (Sections 1, 3, 11–14, 16–18) |
| **Dependencies** | [`MVP_DELIVERY_PLAN.md`](MVP_DELIVERY_PLAN.md), [`IMPLEMENTATION_MILESTONES.md`](IMPLEMENTATION_MILESTONES.md), [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md), [`../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md) |

> **Absolute Zero-Live-Data Rule:** **NO real student personal data, health status, phone number, matric number, payment, or clinical specimen record** may enter *Local Dev*, *CI*, *Staging*, *Demo*, or *AI coding tools* — and **ZERO live student processing may occur in Production before Gate B (`MS-8`) unanimous sign-off is complete** (`WNT-006`, `NFR-004`, `NFR-022`).

---

## 1. Five-Stage Controlled Rollout Pipeline

```mermaid
flowchart LR
    S1["1. Local Dev (Synthetic Only)"]
    S2["2. Staging / Synthetic (Gate A)"]
    S3["3. Internal Sandbox Walkthrough (NDA Demos)"]
    S4["4. Closed Single-Institution Pilot (Post Gate B)"]
    S5["5. Multi-Institution Scale (Measured Ops)"]

    S1 --> S2 --> S3 --> S4 --> S5
```

| Stage | Environment & Data Rule | Permitted Users | Entry Gate | Rollout Constraint / Exit Criterion |
|---|---|---|---|---|
| **1. Local Dev** | Developer machines; Docker Compose (PG16, Redis, MinIO, ClamAV); **100% synthetic fixtures**; mock PSP/SMS adapters. | Engineering team | `MS-0` ADR lock | PRs require green CI (`lint`, `typecheck`, boundary, `gitleaks`, `Semgrep`, unit/integration). |
| **2. Staging / Synthetic** | Isolated cloud staging mirroring prod topology; **`SYNTHETIC DEMO DATA` banner forced on**; sandbox PSP test keys; mock SMS sink (zero outbound real SMS). | Eng, QA, Product, Fractional Advisers | PR merged + `MS-1`+ | **Gate A (`MS-6`)** passes 100% automated `TC-DOM`/`FIN`/`SEC` + `TC-ACC-01..02`. |
| **3. Internal Sandbox Walkthrough** | Same isolated synthetic staging (or dedicated demo tenant `TEN-SYN-DEMO`); exports watermarked `SYNTHETIC`; resettable seed script. | Founders, Clinical/Legal reviewers, prospective pilot leads (NDA) | **Gate A (`MS-6`)** | Walkthrough feedback triaged; **zero** live uploads permitted during demos. |
| **4. Closed Single-Institution Pilot** | Hardened production region (`DEC-017`); KMS encryption; live PSP & DND SMS; **real data permitted ONLY for approved pilot cohort**. | **1** approved tertiary institution + verified launch primary & confirmatory labs | **Gate B (`MS-8`) unanimous 7-role sign-off** | Start with controlled **small canary cohort** (e.g., first batch/faculty window) → verify payment, booking, check-in, CoC, release, reconciliation → open full pilot cohort. Zero `P0`/`P1` incidents across pilot closeout review. |
| **5. Multi-Institution Scale** | Same multi-tenant architecture (`ADR-006`) adding tenants strictly via `INSTITUTION_ONBOARDING.md`. | Additional universities, polytechnics, colleges of education (+ future Phase 9+ programmes) | Pilot closeout retro + capacity review | Add max 1–2 new institutions per onboarding wave until automated monitoring, support SLAs, and reconciliation confirm headroom. |

---

## 2. Feature-Flag Strategy (`NFR-019`, `ADR-009`)

All risky, vendor-dependent, policy-configurable, or future-phase capabilities are gated behind **server-side typed feature flags** stored in DB/config (audited on every toggle; `SCR-OPS-10`). **Client-side JS flags never act as security boundaries.**

| Flag Category | Representative Flag | Default Value | Activation Requirement |
|---|---|---|---|
| **Prohibited / Unapproved Integrations** | `integration.ndlea.enabled`, `integration.fme.enabled`, `integration.sis_api.enabled`, `integration.tiship.enabled` | **`false` (hard-locked)** | Written government/institutional agreement + legal/security sign-off + code review. Zero mock endpoints exist prior to activation. |
| **Clinical Governance Option** | `programme.mro_clinical_review.enabled` | `false` (configurable per programme) | Written `DEC-021` clinical governance sign-off & verified licensed practitioner role. |
| **Payment & Comms Adapters** | `adapter.psp.active_provider`, `adapter.sms.dnd_route_enabled` | `sandbox` / `mock` in non-prod | `DEC-014` / `DEC-023` approval + live credentials in Vault + webhook dry-run. |
| **Progressive Pilot Kill Switches** | `ops.new_bookings.enabled`, `ops.checkout_intake.enabled`, `ops.async_exports.enabled`, `tenant.<id>.suspended` | `true` in active pilot (kill = `false`) | Instant pause of new intake during incidents without disrupting active specimen tracking, audit logs, or already-released results. |
| **Non-Essential `Could` Features** | `feature.waitlist.enabled`, `feature.bulk_announcements.enabled`, `feature.programme_cloning.enabled` | `false` until tested | Optional enablement post-Gate A without destabilising core workflow. |

*Flag Hygiene Rule:* Review active flags at every milestone retro; remove temporary rollout flags once permanently GA so dead code paths never hide bugs.

---

## 3. Database Migration & Zero-Downtime Release Protocol

All production schema changes follow **expand-and-contract** discipline (`ADR-002`) so application rollbacks stay safe:
1. **Expand:** Add nullable columns / new tables / new indexes (`CREATE INDEX CONCURRENTLY`) — compatible with both `vN` and `vN+1` app containers.
2. **Deploy Code:** Roll out stateless API & worker images running `vN+1` (double-writing or reading safely).
3. **Backfill (Throttled):** Populate new fields asynchronously via worker batches (logged, checkpointed, zero table locks).
4. **Contract (Later Release):** Only **after** `vN+1` is proven stable and rollback window closed, enforce `NOT NULL` or drop superseded columns.

**Hard Prohibition:** Never run destructive `DROP TABLE`, `DROP COLUMN`, or `TRUNCATE` migrations inside the same release as application code changes — and **never** alter immutable clinical (`result_versions`), custody (`chain_of_custody_events`), ledger (`ledger_entries`), or audit (`audit_events`) history.

---

## 4. Rollback & Hotfix Protocol

### 4.1 Rollback Triggers (Immediate Halt)
Execute rollback (or emergency kill switch) immediately upon any of:
- Any suspected **cross-tenant exposure**, auth bypass, or unauthorised clinical-record view (`SEV-1` — also triggers [`../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md)).
- Any **ledger imbalance** (`SUM(debits) != SUM(credits)`), duplicate credit, or broken webhook HMAC verification.
- Any **appointment overbooking** (`booked_count > capacity`).
- Elevated `5xx` error rate or `/health/ready` failure persisting > 5 minutes.
- Misleading clinical status wording or accidental PII in SMS/email/log outputs.

### 4.2 Rollback Procedure (Target `< 15 min` — Rehearsed Before Gate B)
1. **Contain First:** Flip relevant kill switch (`ops.checkout_intake.enabled = false` or `ops.new_bookings.enabled = false`) to stop new mutations cleanly.
2. **Revert Artifact:** Redeploy prior signed container image tag (`vN`) via deployment pipeline (never ad-hoc SSH edits).
3. **Pause Affected Queue Workers:** If a buggy worker job caused bad side effects, pause that BullMQ queue while preserving DLQ payloads for forensic inspection.
4. **Verify Health & Invariants:** Run post-rollback `Tier 0` smoke checks (`/health/ready`, auth login, RLS probe, ledger sum check).
5. **Reconcile — Never Delete History:** Any erroneous payment/booking/result produced during the bad window is corrected **strictly** via compensating ledger reversal, support/rebook action, or immutable `v+1` result amendment — **never** by deleting DB rows.

### 4.3 Emergency Hotfix Branching
- Branch `hotfix/<ticket-id>` directly from the active production release tag (`vX.Y.Z`).
- Require minimal scoped fix + targeted regression test reproducing the exact bug + **mandatory CI security checks + Always-On Invariants** (never bypass `gitleaks`, RLS, or ledger tests!).
- Dual sign-off (`Tech Lead` + `QA/Founder`) for emergency deploy; cherry-pick back to `main` immediately; log blameless post-incident review (`CAPA` in `SCR-QA-06`) within 48 hours.

---

## 5. Release Communication Rules

1. **Privacy-Safe Release Notices:** External student/lab/institution release announcements never disclose internal vulnerabilities, student counts `< k`, or other tenants' names.
2. **Advance Notice for Breaking Schedule/Fee Windows:** Operational maintenance affecting live check-in hours or booking windows requires advance notice to the affected institution and partner labs (`Africa/Lagos` off-peak preferred, e.g., late-night windows).
3. **Honest Status Messaging:** If an external PSP or SMS gateway degrades, display calm honest status copy (*"Payment verification is temporarily delayed — do not pay again while we check your transaction."*) instead of silently failing or blaming users.
4. **Versioned Legal/Policy Changes:** Publishing a revised privacy notice or terms (`SCR-PUB-06`) bumps the version ID and notifies active users clearly — never silently rewriting consent text tied to historical acceptances (`FR-018`).
5. **No Marketing Overclaims:** Release notes and changelogs strictly avoid claiming NDLEA/FME endorsement, lab ownership, or diagnostic capability (`DEC-005`, `WNT-004`).

---

## 6. Versioning Convention (`PROPOSED`)

Use **Semantic Versioning (`MAJOR.MINOR.PATCH`)** on immutable Git tags (`v0.1.0-alpha` → `v0.x.0-rc` for Synthetic Gate A → `v1.0.0` strictly at **Gate B Live Pilot launch**). Every production release tag links directly to:
- Release Notes & Risk Summary
- Schema Migration Diff (expand/contract verified)
- CI Pipeline & Security Scan Artifact
- Gate A / Gate B Sign-Off Record in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md)
