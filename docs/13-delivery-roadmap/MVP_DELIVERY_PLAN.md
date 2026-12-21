# Ally Care — MVP Delivery Plan

| Field | Value |
|---|---|
| **Document ID** | `RDM-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder & Delivery Lead |
| **Source References** | `SRC-001` (Sections 1, 3, 12, 16–18), `SRC-002` |
| **Dependencies** | [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md), [`../03-product/MVP_DEFINITION.md`](../03-product/MVP_DEFINITION.md), [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md), [`../14-governance/OPEN_DECISIONS.md`](../14-governance/OPEN_DECISIONS.md) |

> **Bootstrapped Delivery Principle:** No calendar delivery dates or headcount promises are fabricated here. Effort is expressed in **indicative relative sizing (`XS`, `S`, `M`, `L`, `XL`)** so the founder can calibrate exact sprint timelines once team availability and external legal/institutional lead times are confirmed.

---

## 1. Indicative Relative Sizing Key

| Size | Relative Engineering / Workstream Weight | Guidance for Bootstrapped Planning |
|---|---|---|
| `XS` | Trivial configuration / single review | Fast verification or sign-off packet |
| `S` | Small contained slice | 1–2 focused deliverables, single module |
| `M` | Standard vertical slice | Full service + API + UI + automated tests across 1 module |
| `L` | Complex cross-cutting slice | High security/concurrency/clinical rigor + deep test suite |
| `XL` | Multi-module programme milestone | Typically split into 2–3 checkpoints before merging |

*Note:* External legal, CAC/trademark, NDPC/DPIA, clinical advisory, MLSCN lab inspection, and university Senate/procurement cycles have **variable calendar lead times outside engineering control** — track them weekly from Phase 0.

---

## 2. Four Parallel Workstreams

| Workstream | Lead Role | Scope | Primary Bottleneck |
|---|---|---|---|
| **WS-1: Product, Brand & UX** | Product Lead / Brand Designer | Resolve `DEC-001` (rebrand if needed), `DEC-008` tokens, `DEC-009` SVG masters, `DEC-025` route reconciliation, responsive Figma specs for 50 screens, plain-English clinical copy & synthetic dataset authoring. | Founder sign-off on brand/name & clinical copy clarity. |
| **WS-2: Core Engineering & Architecture** | Tech Lead / Full-Stack Engineers | Modular monolith (`ADR-001`), PG16 + RLS (`ADR-002`, `006`), Auth/MFA/ABAC (`ADR-007`), `M01`–`M12` vertical slices, double-entry ledger (`ADR-008`), BullMQ + Outbox (`ADR-005`), Next.js 5 workspaces (`ADR-003`, `004`), typed adapters (`ADR-009`). | Maintaining strict invariant coverage while keeping scope lean. |
| **WS-3: QA, Security & SRE** | QA / Security Engineer (fractional OK pre-pilot) | CI gates (`gitleaks`, `Semgrep`), Testcontainers RLS/concurrency suites (`TC-DOM`, `TC-FIN`, `TC-SEC`), `axe-core` + NVDA/TalkBack (`TC-ACC`), `k6` load testing (`TC-PERF`), DR backup/restore drill, external pen-test coordination (`DEC-024`). | Production-like staging parity & independent pen-test booking. |
| **WS-4: Legal, Privacy, Clinical & Institutional Ops** | Founder + External Counsel / DPCO / Clinical Adviser | CAC & trademark clearance (`DEC-001`), NDPA Controller/Processor DPA (`DEC-018`), cloud residency (`DEC-017`), consent/minor rules (`DEC-019`), retention (`DEC-022`), clinical SOPs & MRO/dual-control rules (`DEC-021`), MLSCN lab verification, pilot institution MSA (`DEC-016`), PSP/SMS contracts (`DEC-014`, `023`). | External stakeholder & regulatory turnaround times (**true live-launch critical path**). |

---

## 3. Critical Path Analysis

```mermaid
flowchart TD
    subgraph EngPath["Engineering Critical Path (Synthetic Gate A)"]
        E0["MS-0: ADR & Route Lock (DEC-007..013, 025)"]
        E1["MS-1: Repo, PG16/RLS, Auth/MFA, Audit (M01/M02/M12)"]
        E2["MS-2: Programme + Cohort + Consent (M03/M04)"]
        E3["MS-3: Labs, Slot Lock, Specimen/CoC (M05/M06/M07)"]
        E4["MS-4: Results, Confirmatory & Dual-Control (M08)"]
        E5["MS-5: Ledger, PSP Webhook & Recon (M09)"]
        E6["MS-6: 5 Dashboards, k-Suppress, QA/BG (M10/M11/M12)"]
        E7["MS-7: Vendor Adapters, Flags & Hardening"]
        E0 --> E1 --> E2 --> E3 --> E4 --> E5 --> E6 --> E7
    end

    subgraph NonEngPath["Non-Engineering Critical Path (Live Gate B)"]
        L1["CAC & Trademark Clearance (DEC-001 — BLOCKED)"]
        L2["Legal / DPA / Residency / Consent (DEC-017..019, 022)"]
        L3["Clinical SOP, MRO & Appeals Sign-Off (DEC-021)"]
        L4["MLSCN Primary + Confirmatory Lab Verification"]
        L5["Pilot Institution MSA & Approval (DEC-016)"]
        L6["PSP Live KYC & DND SMS Approval (DEC-014, 023)"]
    end

    GA["Gate A: Synthetic Sandbox Release"]
    E7 --> GA
    GA --> PT["MS-8: Load Test + 3rd-Party PenTest + Restore Drill"]
    L1 --> GB["Gate B: Live Pilot Go/No-Go"]
    L2 --> GB
    L3 --> GB
    L4 --> GB
    L5 --> GB
    L6 --> GB
    PT --> GB
```

### Bootstrapped Team Capacity Posture (Lean Configuration)

To avoid over-hiring before pilot validation, execute MVP with the following minimum functional coverage (roles may be combined during Phase 1–6 **except** clinical, legal, and independent pen-test reviews):

| Role | Engagement Posture | Mandatory Independence Rule |
|---|---|---|
| **Founder / Product Owner** | Continuous | Approves scope, `DEC-*`, commercial terms, and leads institution/partner negotiations. |
| **Lead Full-Stack / Backend Architect** | Core Builder (full focus) | Owns `M01`–`M12`, RLS, ledger, OpenAPI, CI/CD. Cannot self-approve security pen-test. |
| **Frontend / UX Engineer** *(or combined w/ Lead)* | Core Builder (Phases 2–6) | Owns 5 workspaces, `AC-*` design system, mobile-first 3G perf, WCAG 2.2 AA. |
| **Brand / Product Designer** | Fractional (Phases 0 & 6) | Produces vector SVG masters (`DEC-009`), final Figma tokens, accessibility polish. |
| **QA / Test Automation Specialist** | Fractional / Part-Time (Phases 1–8) | Writes Playwright/k6/negative security cases; runs TalkBack/NVDA checks. |
| **Nigerian Legal Counsel + Licensed DPCO** | External Retainer (Phase 0 → Gate B) | Independent statutory review; signs DPIA, DPA, Controller/Processor split, `DEC-001`. |
| **Medical / Clinical & MLSCN Governance Adviser** | External Retainer (Phase 0 → Gate B) | Independent sign-off on clinical SOPs, confirmatory path, `DEC-021`, lab checks. |
| **Independent Security Tester** | Short Engagement (Phase 8) | Unbiased black/grey-box penetration test prior to Gate B (`DEC-024`). |

---

## 4. Sequencing Strategy: Vertical Slices Inside Each Phase

Rather than building 100% of backend APIs first and 100% of UI months later, deliver **end-to-end vertical slices** with automated invariant tests before advancing:
1. Define OpenAPI contract + DTO validation + error codes.
2. Implement database table blueprint + composite `(tenant_id, id)` FK + RLS policy + triggers.
3. Build domain service logic (strictly testable without UI per `NFR-020`).
4. Implement controller guard + audit/outbox event emissions.
5. Wire responsive UI screen + all 5 states (`loading`, `empty`, `error`, `retry`, `denied`).
6. Attach unit, integration, security negative, and `axe-core` tests before closing the slice.

**Scope Protection Lever (If Runway Tightens):**
- *Never cut:* `M01` MFA/RBAC/RLS, `M04` versioned consent, `M05` lab credential gate, `M06` atomic booking lock, `M07` pseudonymised ID + CoC, `M08` confirmatory path + dual-control + immutable corrections, `M09` balanced ledger + signed webhook verify, `M11` `k`-suppression, `M12` audit + break-glass, `WNT-001`–`006`.
- *Safe to defer post-pilot (`Could` items):* `FR-014` programme cloning UI, `FR-028` slot waitlist automation, `FR-047` bulk announcement composer, advanced visual chart exports beyond clean CSV/PDF summary.

---

## 5. Exit-Gate Checklists: Gate A vs. Gate B

### 5.1 Gate A — Synthetic Sandbox Exit Checklist (No Live Student Data)

Canonical detailed sign-off sheet lives in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md) (Part A). Summary criteria:

- [ ] `SYNTHETIC DEMO DATA` banner visible across all 5 workspaces; exports watermarked `SYNTHETIC` (`TC-DOM-15`).
- [ ] Zero real student PII, real email/SMS recipients, or live payment keys in Staging (`WNT-006`).
- [ ] All unapproved external/government/NDLEA/SIS feature flags locked strictly to `false` (`NFR-019`).
- [ ] CI green: `lint`, `typecheck`, module-boundary check, `gitleaks`, `Semgrep`, dependency audit, OpenAPI drift check.
- [ ] `TC-DOM-01`–`25`, `TC-FIN-01`–`12`, `TC-SEC-01`–`22` passing (`100%` Always-On Invariants clean).
- [ ] `TC-ACC-01`–`02` (`axe-core` + `#1D6F77` contrast guard per `DEC-008`) and core mobile `360px`/3G checks pass.
- [ ] `0` hardcoded AE-FUNAI `₦30,000` or `30/70` splits (`TC-FIN-10`).
- [ ] `0` open `P0` or `P1` defects; Staging QA Evidence Bundle archived.
- **Authority:** Tech Lead + QA Lead + Product Lead.

### 5.2 Gate B — Live Pilot Readiness Exit Checklist (Real Student Data Allowed)

Canonical detailed sign-off sheet lives in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md) (Part B). **Every single item below is a hard blocker — NO partial bypass:**

- [ ] `DEC-001` naming/trademark clearance completed; CAC entity incorporated; final brand domains/assets locked (`DEC-009`, `010`).
- [ ] `DEC-016` pilot institution written approval & MSA executed (scope, recipients, suppression `k`, fee schedule, zero-expulsion clause).
- [ ] `DEC-017` cloud residency + cross-border transfer basis signed off by Nigerian legal counsel.
- [ ] `DEC-018` Controller/Processor allocation & signed DPAs (Institution ↔ Ally Care; Lab ↔ Ally Care).
- [ ] `DEC-019` NDPA Section 28 DPIA signed; legal-approved consent/notice & minor/under-18 wording active; DPO published.
- [ ] `DEC-021` clinical SOPs, confirmatory GC-MS/LC-MS/MS pathway, MRO/dual-control scope, and appeals SOP signed off.
- [ ] `DEC-022` retention durations & legal-hold rules configured.
- [ ] All launch primary **and** confirmatory labs verified against MLSCN rules; agreements signed; unexpired docs stored privately.
- [ ] `DEC-024` independent penetration test completed (`0` open Critical/High findings; re-test evidence archived).
- [ ] `TC-PERF-01`–`07` reproducible load-test report attached (`0` overbookings, `0` duplicate ledger credits, `0` cross-tenant leaks).
- [ ] `TC-ACC-01`–`10` manual NVDA + TalkBack Android audit signed off.
- [ ] Encrypted PITR backups active; **live isolated restore drill passed** within target RTO; `0 kobo` ledger variance verified.
- [ ] Monitoring, PHI-redacted logs, alerting (test-fired), on-call roster, `< 15 min` rollback & kill-switches verified.
- [ ] Live PSP (`DEC-014`) & DND SMS/email (`DEC-023`) cutover dry-run passed.
- [ ] Zero claims of NDLEA/FME endorsement or portal integration anywhere in UI, emails, or contracts (`DEC-005`).
- **Authority:** Unanimous sign-off by Founder, Tech Lead, QA Lead, Finance Owner, Legal/NDPA Adviser, Clinical Adviser, and Pilot Institution Lead.
