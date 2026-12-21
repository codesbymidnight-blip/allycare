# Ally Care — Product Roadmap

| Field | Value |
|---|---|
| **Document ID** | `RDM-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder & Product Lead |
| **Source References** | `SRC-001` (Sections 1–3, 7, 12, 16–18), `SRC-002` |
| **Dependencies** | [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../03-product/MVP_DEFINITION.md`](../03-product/MVP_DEFINITION.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../14-governance/DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md) |

> **Planning Posture:** This roadmap preserves the **Phase 0 → Phase 8** baseline sequence from `SRC-001` §17 (**VERIFIED FROM SOURCE**) and extends it with **Phase 9+** multi-programme expansion (**PROPOSED**). Because Ally Care is bootstrapped and depends on external legal, clinical, MLSCN, and institutional approvals, phasing is **milestone- and gate-driven rather than hard-coded calendar promises**. Zero live student data may be processed before **Gate B** closes.

---

## 1. Visual Roadmap Sequence (Phase 0 → Phase 9+)

```mermaid
flowchart LR
    P0["Phase 0: Discovery & Approvals (DEC-001 / Legal / Clinical)"]
    P1["Phase 1: Core Foundations (M01, M02, M12, CI/RLS)"]
    P2["Phase 2: Institution & Student (M03, M04, Consent)"]
    P3["Phase 3: Provider & Workflow (M05, M06, M07, CoC)"]
    P4["Phase 4: Results & Confirmatory (M08, Dual-Control)"]
    P5["Phase 5: Finance & Ledger (M09, PSP, Recon)"]
    P6["Phase 6: Dashboards & QA (M10, M11, k-Suppression)"]
    P7["Phase 7: Controlled Integrations (Adapters, Flags)"]
    P8["Phase 8: Pilot Readiness (Load, PenTest, Gate B)"]
    P9["Phase 9+: Multi-Programme Expansion (Wellness / Occ Health)"]

    P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9
```

> **Gate A (Synthetic Sandbox Release):** Triggered at the end of **Phase 6** (core MVP complete on 100% synthetic data) and refreshed through **Phase 7**.
> **Gate B (Live Pilot Readiness):** Mandatory Go/No-Go checkpoint closing **Phase 8** before **any** real student record enters production.

---

## 2. Phase-by-Phase Roadmap (`SRC-001` §17 Baseline + Expansion)

| Phase | Name & Objective | Primary Domain Modules | Workspaces Touched | Key Deliverables | Mandatory Exit Gate (Security / Privacy / Clinical) |
|---|---|---|---|---|---|
| **Phase 0** | **Discovery, Governance & Approvals** — Lock brand/legal direction, technical ADRs, design tokens, and initiate external counsel/clinical/pilot institution tracks. | Foundation (Cross-Cutting) | Docs / Design / Legal | Pre-dev docs approved; CAC & Trademarks search initiated (`DEC-001`); `ADR-001`–`012` & `DEC-007`–`013` reviewed; SVG vectorisation started (`DEC-009`); synthetic fixture dataset defined; pilot institution MOU track opened. | No repository scaffolding starts under final public brand until `DEC-001` strategy is set; `DEC-013` stack & `DEC-008` contrast tokens approved; **legal/DPIA/clinical tracks formally engaged**. |
| **Phase 1** | **Technical & Security Foundations** — Scaffold modular monolith, DB schema/RLS foundation, Auth/MFA, tenant model, audit store, outbox, observability, and CI/CD. | `M01`, `M02`, `M12` | Auth (`SCR-PUB-*`), Base Shells | `pnpm` monorepo; PostgreSQL 16 + RLS harness; Argon2id + TOTP MFA + context switch; append-only `audit_events`; transactional outbox + Redis/BullMQ; private S3 quarantine + ClamAV stub; `SYNTHETIC` banner; OpenAPI 3.1 + CI security gates. | `TC-SEC-10`–`14`, `22` green; cross-tenant RLS isolation smoke test passes; secrets scan clean; `0` PII in logs (`NFR-004`). |
| **Phase 2** | **Institution & Student Onboarding** — Deliver tenant hierarchy, versioned programme lifecycle, bulk CSV/XLSX roster import, student claim, eligibility, and versioned notice/consent. | `M02`, `M03`, `M04` | `STU` (`SCR-STU-01..03`), `UNI` (`SCR-UNI-02..03`), `OPS` (`SCR-OPS-02, 04`) | Campus/faculty/cohort tree; programme state machine (`drafted → approved/published`); mandatory confirmatory-pathway publish rule; dry-run CSV import with formula neutralisation; non-enumerating student matching; immutable versioned consent/authorisation capture. | `TC-DOM-10`, `13`, `19`, `20` green; student blocked from checkout/booking without recorded authorisation; notice copy tagged `DRAFT — NOT FOR LIVE USE` pending `DEC-019`. |
| **Phase 3** | **Provider Network, Scheduling & Specimen Workflow** — Build independent partner lab directory, credential gating, concurrency-safe booking, check-in, pseudonymised specimen IDs, and CoC. | `M05`, `M06`, `M07` | `STU` (`SCR-STU-06`), `LAB` (`SCR-LAB-01..04, 09`), `OPS` (`SCR-OPS-03, 05`) | Partner lab + branch records; encrypted licence/EQA storage + expiry alerts; readiness gate blocking expired labs/MLS; slot templates & `FOR UPDATE` booking; reschedule/cancel cutoffs; check-in + pseudonymised specimen barcode; append-only CoC handoff & rejection→recollection flow. | `TC-DOM-09`, `11`, `12`, `17`, `18`, `21`–`23` green; `0` overbooking under 50-worker race (`NFR-010`); zero PII in specimen ID (`FR-030`). |
| **Phase 4** | **Results, Confirmatory Pathway & Amendments** — Implement entry/authorisation separation, strict preliminary enums, dual-control MLS sign-off, confirmatory referral, and immutable corrections. | `M08`, `M07` | `LAB` (`SCR-LAB-05..08`), `STU` (`SCR-STU-07..08`), `QA` (`SCR-QA-02`) | Draft preliminary entry (`negative`/`presumptive_positive`/`invalid`/`inconclusive` only); dual-control MLS release gate; auto-routing confirmatory referral (`GC-MS`/`LC-MS/MS`); optional MRO clinical review gate (flagged per `DEC-021`); immutable `v+1` amendment workflow; zero-adverse-action invariant check. | `TC-DOM-01`–`08`, `16` green; `0` disciplinary hooks (`WNT-001`); preliminary positives cannot render as definitive diagnoses (`TC-ACC-10`); Ops denied raw clinical read (`FR-055`). |
| **Phase 5** | **Finance, Payments & Double-Entry Ledger** — Deliver configurable fee schedules, hosted PSP checkout, signed webhook verification, balanced kobo ledger, refunds, and reconciliation. | `M09` | `STU` (`SCR-STU-04..05`), `UNI` (`SCR-UNI-05`), `OPS` (`SCR-OPS-06`) | Effective-dated versioned kobo schedules (`10,000 bps`); waivers/exemptions; hosted PSP adapter (sandbox mode); HMAC webhook verify + replay protection; immutable balanced double-entry journals; maker/checker refunds; 3-way settlement reconciliation exception queue. | `TC-FIN-01`–`12` green; `0 kobo` variance on odd-amount splits & 5× webhook replay (`NFR-011`); `0` hardcoded AE-FUNAI `₦30,000`/`30/70` (`DEC-004`); `0` PAN/CVV/PIN ingress (`WNT-005`). |
| **Phase 6** | **Communications, Dashboards, QA & Audit** — Complete privacy-safe alerts, all 5 role-specific dashboards, `k`-suppression analytics, async exports, support/appeals, CAPA, and break-glass. | `M10`, `M11`, `M12` | All 5 Workspaces (Full 50 Screens) | Privacy-safe email/SMS/in-app templates + DLQ; 5 typed bootstrap read models + freshness metadata; `k`-suppression + complementary suppression (`DEC-020`); purpose-gated `SCR-UNI-06`; re-authorised async CSV/PDF exports; support & dispute tickets; CAPA register; Break-Glass workflow (`FR-055`). | **Gate A (Synthetic Sandbox):** Full `TC-DOM-01`–`25`, `TC-FIN-01`–`12`, `TC-SEC-01`–`22`, `TC-ACC-01`–`10` clean; `0` open P0/P1 defects; `SYNTHETIC` watermarking active everywhere. |
| **Phase 7** | **Controlled Integrations & Feature Flags** — Activate approved vendor adapters (primary/backup PSP sandbox→live test, Nigerian SMS/email DND routes, ClamAV), keep unapproved integrations locked `false`. | `M09`, `M10`, Adapters | `OPS` (`SCR-OPS-07, 09, 10`) | Production-ready PSP adapter (selected per `DEC-014`); DND-compliant SMS + email adapter (`DEC-023`); webhook secret rotation; circuit breakers/timeouts/backoff; strict feature-flag kill switches (`NDLEA`/`FME`/`SIS`/`TISHIP` locked `false`). | `TC-SEC-17`, `20`, `21` green; resilience chaos tests pass (simulated PSP/SMS outage); zero unapproved government/SIS endpoints exist (`WNT-004`). |
| **Phase 8** | **Pilot Readiness, Load, PenTest & Gate B** — Execute load profile, independent penetration test, DR restore drill, manual a11y audit, and collect all non-engineering legal/clinical/MLSCN sign-offs. | Platform-Wide | All 5 Workspaces + Prod Infra | Reproducible `k6` report (`TC-PERF-01`–`07`); 3rd-party pen-test (`DEC-024`) + remediation re-test; live backup restore drill; NVDA + TalkBack Android audit; live cloud setup (`DEC-017`); signed DPAs, DPIA, clinical SOPs, MLSCN checks, pilot MSA (`DEC-016`, `018`, `019`, `021`, `022`). | **Gate B (Live Pilot Go/No-Go):** 100% pass across engineering, security, legal, privacy, clinical, MLSCN, and pilot institution signatures in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md). |
| **Phase 9+** | **Post-Pilot Expansion *(PROPOSED — Conditional on Pilot Outcomes)*** — Scale to additional tertiary institutions and activate configurable non-drug screening programme types. | `M03` Templates, `M05`, `M09`, Optional `M10` | Multi-Tenant Scale + New Templates | Multi-institution onboarding playbook refinement; **general campus wellness, infectious disease screening, occupational health, and pre-employment screening** programme templates; optional SIS/LIS APIs (only with partner contract); optional TISHIP/HMO module (only with NHIA contract); brand tagline evolution review (`DEC-010`); optional native companion apps (if measured demand justifies beyond `DEC-012`). | Each new programme type requires updated DPIA, clinical governance SOP, and written institutional/employer agreement before activation. |

---

## 3. Non-Negotiable Sequencing Rules

1. **Security & Isolation First:** Never build feature UI screens before `M01` (Auth/MFA/ABAC), `M02` (Tenant/RLS), and `M12` (Audit/Outbox) foundations are verified (`Phase 1`).
2. **Clinical Safety Before Payments:** Complete the 9-stage clinical coordination, confirmatory pathway, and zero-adverse-action invariants (`Phases 3–4`) before activating commercial settlement (`Phase 5`).
3. **Zero Premature Integrations:** Defer custom university SIS integrations, direct lab LIS links, NDLEA/FME interfaces, NHIA/TISHIP billing, Kubernetes, and Kafka until written agreements or measured scale triggers exist (`ADR-012`, `WNT-004`).
4. **Parallel Non-Engineering Critical Path:** Legal counsel (`DEC-001`, `017`, `018`, `019`, `022`), clinical governance (`DEC-021`), MLSCN lab verification, and pilot institution contracting (`DEC-016`) **must run in parallel starting Phase 0** — otherwise they become the ultimate launch blocker after engineering finishes Phase 7.

---

## 4. Related Delivery & Governance Documents

- [`MVP_DELIVERY_PLAN.md`](MVP_DELIVERY_PLAN.md) — Bootstrapped workstreams, critical path, capacity posture, and Gate A / Gate B checklists.
- [`DEVELOPMENT_EPICS.md`](DEVELOPMENT_EPICS.md) — `EPIC-00`–`EPIC-11` mapped to modules, workspaces, `FR`/`NFR`/`ADR`.
- [`DEVELOPMENT_TASK_BREAKDOWN.md`](DEVELOPMENT_TASK_BREAKDOWN.md) — Actionable tasks separated by Engineering, Design, and Legal/Clinical/Ops.
- [`IMPLEMENTATION_MILESTONES.md`](IMPLEMENTATION_MILESTONES.md) — Formal `MS-0`–`MS-8` sign-off criteria and authorities.
- [`RELEASE_STRATEGY.md`](RELEASE_STRATEGY.md) — Staged rollout, feature flags, rollback, and zero-live-data-before-Gate-B policy.
- [`../14-governance/DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md) — Status of `DEC-001`–`DEC-025`.
