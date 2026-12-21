# AP Care — Master Development Handoff Specification

| Field | Value |
|---|---|
| **Document ID** | `HND-001` |
| **Status** | `DRAFT — PENDING REVIEW` (**Implementation Gate: LOCKED — NO CODE BEFORE APPROVAL**) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder, Product Lead & Technical Architecture Lead |
| **Source References** | `SRC-001` (Sections 1–20), `SRC-002` (Brand Package), `EXT-025`–`EXT-029` |
| **Dependencies** | [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`source-register.md`](../00-foundation/source-register.md), [`MVP_DEFINITION.md`](../03-product/MVP_DEFINITION.md), [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`SYSTEM_ARCHITECTURE.md`](../07-system-architecture/SYSTEM_ARCHITECTURE.md), [`ARCHITECTURE_DECISION_RECORDS.md`](../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md), [`TECH_STACK_RECOMMENDATION.md`](../07-system-architecture/TECH_STACK_RECOMMENDATION.md), [`DATABASE_DESIGN.md`](../08-data-and-integrations/DATABASE_DESIGN.md), [`API_SPECIFICATION.md`](../08-data-and-integrations/API_SPECIFICATION.md), [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md), [`RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md) |

> [!CAUTION]
> **Hard Implementation Gate:** This document hands off a **documentation-only** pre-development foundation. **Do NOT create `package.json`, `tsconfig.json`, source code files, database migrations, Dockerfiles, or live cloud infrastructure** until every condition in **Section 20** is explicitly signed off. **Do NOT process any live student health or screening data** until **Gate B** (Section 18 / [`RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md)) is formally cleared.
>
> **Companion Copy-Ready Prompts:** [`INITIAL_CODEX_PROMPT.md`](INITIAL_CODEX_PROMPT.md) (`HND-002`) · [`INITIAL_ANTIGRAVITY_PROMPT.md`](INITIAL_ANTIGRAVITY_PROMPT.md) (`HND-003`).

---

## 1. Product Summary

**AP Care** *(working name — see `DEC-001` blocker in Section 5)* is a secure, scalable, multi-tenant **digital healthcare coordination platform** for recognised Nigerian tertiary educational institutions (universities, polytechnics, and colleges of education). It connects three independent parties inside one auditable digital workflow:

1. **Tertiary institutions** — define approved programmes, upload eligible cohorts, review aggregate outcomes (with small-group suppression), and authorise clinical follow-up strictly through designated roles.
2. **Students** — verify cohort identity, review plain-English notices and record consent/authorisation, complete outcome-independent payment (or waiver), book partner-lab slots, and privately view released results with plain-language confirmatory guidance.
3. **Independently operated, verified partner laboratories** — perform physical check-in, assign pseudonymised specimen IDs, manage chain-of-custody, enter draft results, provide credentialed MLS authorisation, execute confirmatory referrals (`GC-MS` / `LC-MS/MS`), and issue immutable amendments.

**Positioning Baseline (`VERIFIED` from `SRC-001` §§2–3):** AP Care is strictly a **coordination platform** launching with institution-approved drug-screening coordination and architected for future expansion into general wellness, infectious disease, occupational, and pre-employment screening programmes. AP Care is **not** a laboratory, specimen collector, diagnostic authority, law-enforcement portal, or government agency system.

---

## 2. Business Context

| Dimension | Baseline Context | Source / Status |
|---|---|---|
| **Parent Organisation** | Ally Partners | `VERIFIED` (`SRC-001` §1) |
| **Proposed Operating Entity** | AP Care Health Technologies Limited *(subject to CAC search, reservation & IP clearance — never assert as incorporated or cleared)* | `OPEN DECISION` (`DEC-001`) |
| **Target Market** | Recognised Nigerian tertiary institutions — NUC universities, NBTE polytechnics/technical institutions, NCCE colleges of education — starting with **one approved pilot institution** before scaling | `VERIFIED` (`SRC-001` §2) |
| **Financing Posture** | **Bootstrapped** — optimise for security, clinical correctness, maintainability, Nigerian engineering hiring fit, and low operational overhead rather than premature enterprise tooling | `VERIFIED` (`SRC-001` §1) |
| **Policy & Market Posture** | Publicly reported NDLEA / Federal Ministry of Education policy announcements (July 2025) face institutional and stakeholder debate; AP Care must **never** depend on an assumed federal mandate or claim NDLEA/FME endorsement, partnership, or portal integration | `VERIFIED` (`SRC-001` §2; `RSK-002`) |
| **Commercial Pricing Rule** | Pricing, waivers, and multi-party fee splits are **per-institution and per-programme configurable**. Historic AE-FUNAI `₦30,000` / `30/70` references are **explicitly forbidden** as hardcoded defaults (`DEC-004`, `WNT-003`) | `VERIFIED` (`SRC-001` §§2, 9) |
| **Expansion Strategy** | Multi-programme generic schema supporting Phase 1 drug-screening coordination and later wellness, infectious disease, occupational, and pre-employment screening without core rewrites | `VERIFIED` (`SRC-001` §§2, 7) |

---

## 3. Confirmed Requirements (`SRC-001` Baseline — `Must` Summary)

The complete 9-field requirement specification lives in [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) (**55 FRs**: `48 Must`, `4 Should`, `3 Could`; **22 NFRs**: `19 Must`, `3 Should`). Every `Must` item below derives from the `SRC-001` baseline and represents the **pilot minimum safe foundation** (implementation detail marked `PROPOSED` in the PRD pending tech-lead review).

### 3.1 Functional `Must` Baseline (`48` Requirements Across All `12` Modules)

| # | Module | `Must` `FR` IDs | Core Verified Baseline Capability |
|---:|---|---|---|
| **M01** | **Identity & Membership** | `FR-001`–`FR-005` | Argon2id/modern hashing, rotating refresh tokens, revocation; mandatory MFA for privileged roles; server-verified multi-tenant context switching (cache wipe); server-side RBAC/ABAC; invite/reset/lockout/suspend lifecycle (anti-enumeration). |
| **M02** | **Tenant & Institution** | `FR-006`–`FR-009` | Independent tenant lifecycle (`tenant_id`); campus/faculty/dept/session/cohort hierarchy; versioned tenant config (notice ref, suppression floor `k`, `Africa/Lagos` TZ, channels); delegated admin roles & dual-control assignments. |
| **M03** | **Programme Management** | `FR-010`–`FR-013` | Versioned multi-programme entity; lifecycle `drafted → institution approval → approved/published → paused/closed` (immutable post-publish); mandatory panel + confirmatory pathway binding; server-enforced rules & recipient policy. |
| **M04** | **Student Onboarding** | `FR-015`–`FR-018` | CSV/XLSX bulk import (dry-run preview, formula neutralisation, atomic commit); self-registration + cohort matching (anti-enumeration); eligibility evaluation + audited overrides; versioned privacy notice & immutable consent/authorisation capture pre-payment/booking. |
| **M05** | **Provider Network** | `FR-020`–`FR-023` | Independent partner lab entity & multi-branch locations; MLSCN licence/evidence upload (private, scanned) + expiry alerts; automated readiness/authorisation block on expired credentials; explicit `(tenant, programme, service_scope)` assignment grants. |
| **M06** | **Scheduling** | `FR-024`–`FR-027` | Slot templates, capacity caps & blackout dates; DB-locked zero-overbooking reservation (`FOR UPDATE`); atomic cutoff-aware reschedule/cancel; attendance tracking (`attended`, `no-show`) with non-punitive rebooking prompt. |
| **M07** | **Screening Coordination** | `FR-029`–`FR-033` | Tracked `ScreeningOrder` pinned to programme version; check-in ID verify + pseudonymised non-PII specimen ID; rejection reason codes + recollection flow (no fee double-charge); append-only chain-of-custody; linked confirmatory referral (`GC-MS` / `LC-MS/MS`) on `presumptive positive`. |
| **M08** | **Results** | `FR-034`–`FR-039` | Scoped draft entry (separate from authorisation); strict preliminary enum (`negative`, `presumptive positive`, `invalid`, `inconclusive`); credentialed single/dual-control MLS authorisation; confirmatory linkage; immutable versioned amendments (`v+1`); policy-scoped release + **zero automatic adverse/disciplinary hooks**. |
| **M09** | **Finance** | `FR-040`–`FR-044` | Configurable effective-dated kobo fee schedules (outcome-independent, `10,000 bps`); server-side invoices/waivers + idempotent hosted PSP checkout (zero raw cards); signed HMAC webhook + S2S verify (replay-safe); immutable balanced double-entry ledger; settlement reconciliation + dual-control partial/full refunds. |
| **M10** | **Communications** | `FR-045` | Privacy-safe versioned in-app, email & SMS templates (**zero clinical outcomes, analytes, or tokens in body/subject/URL**). |
| **M11** | **Dashboards & Reports** | `FR-048`–`FR-050` | 5 dedicated workspace bootstrap read models with cursor pagination & `last_updated_at` freshness; default aggregate University reporting with server-side small-group suppression (`< k` + complementary); MFA + purpose-declared + audited student-level unlock (`FR-050`). |
| **M12** | **Quality, Support & Audit** | `FR-052`, `FR-053`, `FR-055` | Tamper-evident append-only audit log (`SELECT/INSERT` only for app role); SLA-tracked support tickets & confidential result disputes/appeals; dual-approved expiring Break-Glass workflow for internal Ops/QA (`FR-055`). |

### 3.2 Non-Functional `Must` Baseline (`19` Requirements)

| `NFR` IDs | Core Requirement Summary |
|---|---|
| `NFR-001`–`NFR-005` | Multi-tenant isolation defence-in-depth (incl. RLS, cache, queues, exports); TLS 1.2+/1.3 + AES-256/KMS encryption at rest & secret externalisation; OWASP Top 10 hardening; NDPA 2023 privacy-by-design & synthetic-only non-prod; UTC ISO-8601 + `correlation_id` auditability. |
| `NFR-006`, `NFR-007`, `NFR-009` | **Provisional load-test targets** (*NOT capacity promises* — Section 16): `500` concurrent sessions, `100 req/s` sustained 15 min, `10,000` synthetic student cohort scale. |
| `NFR-010`–`NFR-013` | Zero appointment overbooking; zero duplicate payment credits/settlements; external dependency resilience (timeouts, circuit breakers, exponential backoff + jitter, DLQ, graceful degradation); encrypted backups + approved RPO/RTO + verified restore drills. |
| `NFR-014`–`NFR-015` | WCAG 2.2 Level AA accessibility (incl. `#1D6F77` teal remediation per `DEC-008`); mobile-first responsive UX optimised for mid-range Nigerian Android & intermittent 3G/4G (`360px` viewport). |
| `NFR-017`–`NFR-020`, `NFR-022` | Zero PCI card storage + integer kobo arithmetic + balanced ledger; modular monolith (`M01`–`M12`) + stateless API + OpenAPI 3.1; adapter-isolated, feature-flagged external integrations (`false` by default for unapproved systems); server-side business rule enforcement testable without UI; clinical-safety guardrails & persistent `SYNTHETIC` non-prod watermarking. |

---

## 4. Proposed Requirements (`PROPOSED` — Awaiting Founder Approval)

All items below are **`PROPOSED`** recommendations beyond the strict minimum `Must` baseline and require explicit approval before entering sprint scope:

| Type | IDs | Proposed Capability | Default MVP Posture |
|---|---|---|---|
| **Functional (`Should`)** | `FR-019` | Plain-English test-day preparation checklist & optional non-clinical accessibility accommodation note | Recommended in MVP (`Student Portal`) |
| **Functional (`Should`)** | `FR-046` | Delivery status/DND tracking, user optional-alert preferences, bounded retries & Ops DLQ console | Recommended in MVP (`M10`) |
| **Functional (`Should`)** | `FR-051` | Async large report/export generation with dual-point AuthZ check (request + download) & signed URLs | Recommended in MVP (`M11`) |
| **Functional (`Should`)** | `FR-054` | Quality Incident & CAPA register (root cause, due dates, verifier-gated closure evidence) | Recommended in MVP (`QA Workspace`) |
| **Functional (`Could`)** | `FR-014`, `FR-028`, `FR-047` | Programme template cloning; automated slot waitlist; operational bulk announcement composer | **Deferred post-pilot** unless requested |
| **Non-Functional (`Should`)** | `NFR-008`, `NFR-016`, `NFR-021` | `2×` burst (`200 req/s` × `60s`) test profile; full OTel/Sentry/metrics observability; full `NGN`/`Africa/Lagos`/`+234`/i18n-ready localisation helpers | Recommended for MVP hardening |
| **Engineering/UX Proposals** | `DEC-008`, `DEC-011`–`DEC-014` | Accessible tokens `#1D6F77` / `#5E5399`; `Plus Jakarta Sans` + `JetBrains Mono` + `Lucide`; selective PWA; TypeScript modular monolith stack; vendor-neutral PSP/SMS shortlist | Pending Founder / Tech Lead sign-off |

---

## 5. Founder Decisions Outstanding

> *Canonical Governance Note:* Formal status tracking resides in `docs/14-governance/DECISION_REGISTER.md` *(companion governance artefact — verify present once full documentation suite is assembled)*. No decision below may be assumed `APPROVED` by an engineer or AI coding agent.

| Decision ID | Topic | Current Status | Impact / Blocking Gate |
|---|---|---|---|
| **`DEC-001`** | **Brand & Legal Entity Name (`AP Care` / `AP Care Health Technologies Ltd` — superseding legacy `Ally Care` & rejecting `ap Care - App` / `Ally Partner Care`)** | **`PROPOSED`** | Adopted after comparative desk research (`4.60/5.00`; eliminates direct `ALLYCare` / BAS Group conflict; fits 11-char Nigerian SMS Sender ID limit). **Never abbreviate to standalone `APC`.** Pending formal CAC & Nigerian Trademarks Registry search (Classes 35, 36, 42, 44) before final incorporation, domain purchase, print, or app listings ([`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md)). |
| **`DEC-004`** | **Configurable Fee Schedules (No AE-FUNAI Defaults)** | `BASELINE RULE` | Never hardcode historic `₦30,000` or `30/70` splits. Final pilot fee schedule & split percentages await pilot institution contract. |
| **`DEC-008`** | **Accessible UI Contrast Tokens (`#1D6F77`, `#5E5399`)** | `PROPOSED` | **Blocks UI token freeze.** Raw `#54C1C9` fails WCAG 2.2 AA (`2.13:1` on white). Confirm darkened light-surface text/link extensions before building component library. |
| **`DEC-009`** | **Vector Logo Masters & Asset Remediation (`SRC-002`)** | `OPEN DECISION` | **Blocks public web/print launch.** Commission clean SVG vector masters, resolve 3 divergent cross geometries, re-export true transparent PNGs/WebP (5 of 8 `.png` files in `SRC-002` carry JPEG payloads), standardise two-tone vs solid Indigo wordmark. |
| **`DEC-010`** | **Tagline Scope (`Coordinated Campus Healthcare`)** | `OPEN DECISION` | Confirm Phase 1 campus tagline vs future multi-programme expansion tagline. |
| **`DEC-011`** | **Typography & Icon Set (`Plus Jakarta Sans` / `Inter` + `JetBrains Mono` + `Lucide`)** | `PROPOSED` | **Blocks UI scaffold.** Approve self-hosted SIL-OFL WOFF2 variable fonts & MIT icon library (supporting `₦` and tabular numerals). |
| **`DEC-012`** | **Mobile Delivery Posture (Web + Selective PWA)** | `PROPOSED` | Confirm `ADR-004`: defer native iOS/Android apps (`React Native`/`Flutter`/native) until post-pilot validation. |
| **`DEC-013`** | **Canonical Technology Stack & ORM Choice** | `PROPOSED` | **Blocks Phase 1/2 repo bootstrap.** Approve [`TECH_STACK_RECOMMENDATION.md`](../07-system-architecture/TECH_STACK_RECOMMENDATION.md) (`ADR-003`), including **Drizzle ORM vs Prisma ORM** preference (both paired with raw SQL RLS migrations). |
| **`DEC-014`** | **PSP & Nigerian SMS/Email Vendor Shortlist** | `OPEN DECISION` | Select commercial launch candidate(s) behind adapters (`Paystack` / `Monnify` / `Flutterwave` / `Remita`; DND-compliant SMS: `Termii` / `Africa's Talking` / `Infobip`; Email: `Resend` / `Postmark` / `SES` / `ZeptoMail`). |
| **`DEC-016`** | **Initial Pilot Institution Selection & Written MOU** | `OPEN DECISION` | **Hard Blocker (`BLK-01`) before live pilot.** Identify target institution, cohort size, approved policy, commercial terms, and signed executive approval. |
| **`DEC-017`** | **Production Cloud Region & NDPA 2023 Data Residency** | `OPEN DECISION` | **Blocks production provisioning.** Choose Option A (managed PaaS EU/closest edge), Option B (AWS `af-south-1` / `eu-west-1` or DO), or Option C (verified Nigerian local Tier-3 cloud) **only after** legal review of cross-border transfer requirements. |
| **`DEC-018`** | **NDPA 2023 / NDPC GAID Legal Review & DPIA** | `OPEN DECISION` | **Hard Blocker (`BLK-02`).** Written opinion from Nigerian privacy counsel covering lawful basis, controller/processor DPAs, cross-border transfers, DPIA, and NDPC registration/CAR obligations. |
| **`DEC-019`** | **Consent Wording, Retention Schedule (`RET-*`) & Suppression Floor (`k`)** | `OPEN DECISION` | **Hard Blocker (`BLK-02`).** Legal/tax/clinical approval of student privacy notice copy, exact retention years (clinical/FIRS/CAMA/audit), and final `k` threshold (provisional `k = 5`). |
| **`DEC-021`** | **Clinical & Laboratory Governance SOPs** | `OPEN DECISION` | **Hard Blocker (`BLK-03`).** Qualified clinical/lab adviser sign-off on panels, confirmatory `GC-MS`/`LC-MS/MS` pathway, invalid/inconclusive rules, dual-control thresholds, MRO review policy, result-release recipients, and appeals/dispute policy. |
| **`DEC-022`** | **MLSCN Verification of Launch Partner Labs** | `OPEN DECISION` | **Hard Blocker (`BLK-04`).** Verify corporate docs, active MLSCN facility/practitioner licences, QA/EQA evidence, signed SLAs, and confirmatory referral lab coverage. |
| **`DEC-025`** | **Cross-Document Route & Screen-ID Reconciliation** | `OPEN DECISION` | **Resolve in Phase 0 BEFORE writing routes!** Two documented drifts exist (detailed in box below). |

> [!WARNING]
> **Mandatory Phase 0 Reconciliation (`DEC-025`) — Resolve Before Coding Any Route:**
> 1. **Workspace Route Prefixes & Auth Path Drift:** [`INFORMATION_ARCHITECTURE.md`](../04-user-experience/INFORMATION_ARCHITECTURE.md) (`UX-004`) specifies **`/university/*`** and **`/auth/login`**, whereas [`SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`DSN-006`) specifies **`/institution/*`** and **`/auth/sign-in`**.
> 2. **Screen-ID Numbering Drift:** [`USER_STORIES.md`](../04-user-experience/USER_STORIES.md) (`UX-003`) aligns with `UX-004` numbering (e.g., `SCR-PUB-05/06` for login/activate, `SCR-STU-03` verification, `SCR-STU-04` authorisation, `SCR-STU-05` payments, `SCR-STU-09` results), whereas `DSN-006` numbers those differently (`SCR-PUB-02` sign-in, `SCR-PUB-03` activate, `SCR-STU-02` profile, `SCR-STU-03` consent, `SCR-STU-04` pay, `SCR-STU-05` receipts, and `SCR-LAB-01..09` vs `US-LAB-01..10`).
>
> **Action Required in Phase 0:** Pick **one** canonical route prefix (`/institution/*` vs `/university/*` and `/auth/sign-in` vs `/auth/login`) and **one** canonical `SCR-*` mapping table, then update `UX-003`, `UX-004`, and `DSN-006` in lockstep before scaffolding Next.js App Router segments.

---

## 6. Approved Brand Direction (`SRC-002` — Preserved Untouched)

The six supplied brand palette hex codes from [`source-materials/brand-assets/BRAND_GUIDELINES.md`](../../source-materials/brand-assets/BRAND_GUIDELINES.md) **must remain untouched**:

| Swatch Name | Hex | Brand Role | Permitted Use |
|---|---|---|---|
| **Deep Indigo** | `#3B3E95` | Primary | Wordmark, primary CTAs, active nav, key headings, app icon container |
| **Turquoise Teal** | `#54C1C9` | Secondary | Brand accent bars, ribbon motifs, illustrations, text/icons **on `#272968` ONLY** |
| **Muted Lavender** | `#7A6FB8` | Supporting | Secondary ribbon layer, decorative motifs, chart series, borders/large graphic accents |
| **Dark Indigo** | `#272968` | Deep Surface | Dark sidebar/nav shells, auth split panels, hero dark cards, signage totems |
| **Charcoal** | `#333333` | Neutral Text | Primary body copy, table values, labels, headings on light canvases |
| **Soft Off-White** | `#F4F7FB` | Light Canvas | Primary app workspace canvas, subtle alternating surfaces |

**Caveats Governing Implementation (`DEC-008`–`DEC-011`):**
- **60 / 30 / 10 Balance:** `60%` calm light surfaces (`#F4F7FB` / `#FFFFFF`), `30%` Indigo/Charcoal structure, `10%` Teal/Lavender accents.
- **No Superseded Assets:** Never use files in `source-materials/brand-assets/initial_concepts/` in any UI, demo, or pitch asset.
- **Asset Remediation (`DEC-009`):** `SRC-002` lacks SVG vector masters and 5 of 8 `.png` files contain lossy JPEG payloads; commission vector masters before production launch.
- **Wordmark & Cross Geometry (`DEC-009`):** Prefer solid Deep Indigo `#3B3E95` wordmark on light UI surfaces (white on `#272968`); reserve two-tone display wordmark pending vector approval.
- **Visual Honesty:** Zero fake NDLEA, Federal Ministry of Education, MLSCN, or university seals/endorsements; zero fabricated testimonials.

---

## 7. Design-System References

| Document | ID | Key Engineering Content |
|---|---|---|
| [`BRAND_STRATEGY.md`](../05-brand-and-design/BRAND_STRATEGY.md) | `BRD-001` | Positioning, voice, tone, non-punitive clinical messaging principles |
| [`BRAND_GUIDELINES.md`](../05-brand-and-design/BRAND_GUIDELINES.md) | `BRD-002` | Core palette, logo rules, imagery honesty, synthetic badges, `DEC-008`–`011` tracker |
| [`VISUAL_IDENTITY.md`](../05-brand-and-design/VISUAL_IDENTITY.md) | `BRD-003` | Motif panels 1–4, 60/30/10 hierarchy, W3C WCAG 2.2 AA contrast audit table |
| [`LOGO_USAGE.md`](../05-brand-and-design/LOGO_USAGE.md) | `BRD-004` | Lockups, clearspace, minimum sizes, light/dark wordmark rules |
| [`ASSET_REGISTER.md`](../05-brand-and-design/ASSET_REGISTER.md) | `BRD-005` | Provenance of all `SRC-002` files + missing vector/font asset tracker |
| [`DESIGN_SYSTEM.md`](../05-brand-and-design/DESIGN_SYSTEM.md) | `DSN-001` | 3-tier token spine, 5-workspace ergonomics differentiation matrix |
| [`DESIGN_TOKENS.md`](../05-brand-and-design/DESIGN_TOKENS.md) | `DSN-002` | Primitive, semantic & component tokens (ready to map to Tailwind/CSS vars post-approval) |
| [`COMPONENT_LIBRARY.md`](../05-brand-and-design/COMPONENT_LIBRARY.md) | `DSN-003` | Reusable component specs (`AC-SHELL-*`, `AC-SCREEN-STEP`, `AC-PRESUMP-CARD`, `AC-DEMO-BAR`, etc.) |
| [`RESPONSIVE_DESIGN.md`](../05-brand-and-design/RESPONSIVE_DESIGN.md) | `DSN-004` | `360px` mobile-first Android + low-bandwidth 3G budgets + breakpoint grid |
| [`ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md) | `DSN-005` | WCAG 2.2 AA checklist, keyboard, focus, screen reader, reflow, auth paste rules |
| [`SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) | `DSN-006` | Complete **50-screen MVP inventory** (`SCR-PUB-01..06`, `SCR-STU-01..10`, `SCR-LAB-01..09`, `SCR-UNI-01..08`, `SCR-OPS-01..10`, `SCR-QA-01..07`) — reconcile with `UX-003`/`UX-004` under `DEC-025` |

> **Critical WCAG 2.2 AA Contrast Note (`DEC-008`):** Computed exact W3C luminance ratios ([`VISUAL_IDENTITY.md`](../05-brand-and-design/VISUAL_IDENTITY.md)):
> - `#54C1C9` on `#FFFFFF` = **`2.13:1`** (FAIL normal text, large text, and UI controls)
> - `#54C1C9` on `#F4F7FB` = **`1.98:1`** (FAIL)
> - `#54C1C9` on `#272968` = **`6.14:1`** (PASS AA — permitted on Dark Indigo)
> - `#7A6FB8` on `#FFFFFF` = **`4.38:1`** (FAIL 4.5:1 normal text)
> - **Use `PROPOSED` accessible tokens** (`#1D6F77` teal text, `#5E5399` lavender text) on light surfaces. **Presumptive positive** statuses use calm **Muted Lavender/Plum** (`"Confirmatory testing required"`) — **never** alarm red or `"FAILED"`.

---

## 8. Role-Specific Workspaces (Exact 5 Workspaces)

Do **not** collapse these into one generic admin dashboard (`SRC-001` §4). Each workspace carries its own bootstrap endpoint, navigation shell, density, and strict server-side access boundary:

| # | Workspace | Primary Audience | Shell & Density (`DSN-001`/`006`) | Access Boundary | Screens |
|---:|---|---|---|---|---|
| **1** | **Student Portal** | Enrolled / admitted students | `AC-SHELL-STU` — Mobile-first comfortable stack, `5`-tab bottom nav (`360–412px`) | **Own records only** (`student_id == auth.subject`) | `SCR-STU-01..10` |
| **2** | **Laboratory Portal** | Credentialed partner lab staff & authorised MLS | `AC-SHELL-WORK` — Compact clinical workbench, `#272968` rail | **Assigned `(tenant, programme, service_scope)` work only**; clinical auth gated by valid MLSCN licence + MFA | `SCR-LAB-01..09` |
| **3** | **University Dashboard** | Institution admins, programme leads, bursary, authorised medical/counselling staff | `AC-SHELL-UNI` — Balanced executive light shell + tenant bar | Tenant-scoped; **aggregate + `k`-suppression by default**; student-level requires `UNI_CLINICAL_AUTH_VIEWER` + MFA + documented purpose (`FR-050`) | `SCR-UNI-01..08` |
| **4** | **AP Care Operations Console** | Internal AP Care ops, onboarding, finance & support | `AC-SHELL-WORK` — Compact control tower, `#272968` rail | **NO blanket clinical-record access**; privileged clinical inspection requires dual-approved expiring Break-Glass (`FR-055`) | `SCR-OPS-01..10` |
| **5** | **Quality & Audit Workspace** | Authorised QA, compliance & audit personnel | `AC-SHELL-WORK` — High-readability evidence ledger | Read/oversight strictly constrained to QA, credentials, CAPA, audit & compliance remit (raw result values require ticketed purpose/BG) | `SCR-QA-01..07` |

*(Plus shared Public & Auth shell `SCR-PUB-01..06` and `/account/security` MFA/session management.)*

---

## 9. MVP Scope

Detailed workspace and module cutlines reside in [`MVP_DEFINITION.md`](../03-product/MVP_DEFINITION.md) and [`PRODUCT_SCOPE.md`](../03-product/PRODUCT_SCOPE.md).

- **In Scope (Pilot MVP):** End-to-end single-institution drug-screening coordination (cohort CSV/XLSX import → matching → eligibility → versioned consent → configurable fee/waiver + hosted PSP checkout + immutable ledger → concurrency-safe booking → lab check-in + pseudonymised specimen + CoC → draft result → credentialed MLS single/dual-control authorisation → confirmatory `GC-MS`/`LC-MS/MS` referral → immutable amendments → policy-scoped release → `k`-suppressed aggregate dashboards + audited clinical unlock → privacy-safe comms → support/appeals, CAPA, Break-Glass & append-only audit).
- **Deferred Past MVP:** Direct SIS/ERP SSO sync; direct LIS/HL7/FHIR auto-ingestion; native iOS/Android apps; automated waitlist auto-fill (`FR-028`); bulk campaign composer (`FR-047`); WhatsApp/push channels; programme template cloning (`FR-014`); multi-PSP smart failover; automated bank payout APIs; multi-currency; ad-hoc BI builders; AI triage bots; cross-institution benchmarking; automated external regulatory filings.
- **Explicitly Prohibited (`Won't` — `WNT-001`–`WNT-006`):**
  1. `WNT-001` — Automated student expulsion, admission denial, clearance blocking, or disciplinary triggers from any result.
  2. `WNT-002` — Outcome-linked pricing, fees, partner payables, commissions, or staff incentives.
  3. `WNT-003` — Hardcoded historic AE-FUNAI `₦30,000` fees or `30/70` splits as defaults.
  4. `WNT-004` — Unapproved government / NDLEA / Federal Ministry of Education portal integrations, scraping, or endorsement claims.
  5. `WNT-005` — Storage of raw cardholder data (`PAN`, `CVV`, `PIN`) or trusting browser redirects as proof of payment.
  6. `WNT-006` — Processing real student health/screening data in dev, staging, demo, screenshots, or AI coding tools.

---

## 10. Architecture Recommendation

Full details: [`SYSTEM_ARCHITECTURE.md`](../07-system-architecture/SYSTEM_ARCHITECTURE.md), [`BACKEND_ARCHITECTURE.md`](../07-system-architecture/BACKEND_ARCHITECTURE.md), and [`ARCHITECTURE_DECISION_RECORDS.md`](../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md).

**Pattern:** **Clean Modular Monolith** (`ADR-001`) — one repository and deployable stateless HTTP API hosting **12 strictly bounded domain modules**, plus separate stateless background worker process(es) executing durable jobs from the same codebase via PostgreSQL Transactional Outbox + Redis/BullMQ. **No microservices, Kubernetes, Kafka, or data warehouse** in MVP (`ADR-012`).

```mermaid
flowchart LR
    EDGE["1. Edge<br/>(TLS 1.3 · WAF · Rate Limit)"] --> WEB["2. Web Clients<br/>(Next.js 5 Workspaces)"]
    WEB --> API["3. API Layer<br/>(/api/v1 · OpenAPI 3.1)"]
    API --> APP["4. Application Layer<br/>(Use Cases · Tx · Outbox)"]
    APP --> DOM["5. Domain Layer<br/>(M01–M12 Pure Rules)"]
    APP --> DATA["6. Data Layer<br/>(PG16 · Composite FK · RLS)"]
    APP --> CACHE["7. Cache & Queues<br/>(Redis 7 · BullMQ)"]
    CACHE --> WRK["8. Workers<br/>(Outbox · Recon · Comms · AV)"]
    APP --> FILE["9. Files<br/>(Private S3 + Signed URL)"]
    API --> OBS["10. Observability<br/>(Redacted Logs · OTel · Audit)"]
```

**10 Clean-Architecture Layers (`SRC-001` §5):** (1) Edge, (2) Web Clients, (3) API Layer, (4) Application Layer, (5) Domain Layer, (6) Data Layer, (7) Cache & Queues, (8) Workers, (9) Files, (10) Observability.

**12 Exact Domain Modules (`SRC-001` §7):** `M01` Identity & Membership · `M02` Tenant & Institution · `M03` Programme Management · `M04` Student Onboarding · `M05` Provider Network · `M06` Scheduling · `M07` Screening Coordination · `M08` Results · `M09` Finance · `M10` Communications · `M11` Dashboards & Reports · `M12` Quality, Support & Audit. Cross-module calls occur strictly through public application-service interfaces or transactional domain events (zero cross-module direct table writes; zero circular imports enforced in CI).

### Architecture Decision Records Summary (`ADR-001`–`ADR-012` — All `PROPOSED`)

| ADR | Decision | Key Trade-Off / Rule |
|---|---|---|
| `ADR-001` | Modular Monolith Over Microservices | Single ACID boundary; clean extraction seam later |
| `ADR-002` | PostgreSQL 16 as System of Record + RLS | Strict ACID, `FOR UPDATE`, PITR, native RLS |
| `ADR-003` | TypeScript End-to-End (`Next.js` + `NestJS` Fastify) | Single language, strict DI module boundaries (`DEC-013`) |
| `ADR-004` | Mobile-First Responsive Web + Selective PWA | Zero clinical SW caching; no native MVP apps (`DEC-012`) |
| `ADR-005` | Redis 7 + BullMQ + Transactional Outbox | Zero dual-write loss; idempotent consumers + DLQ |
| `ADR-006` | Multi-Tenant Row-Scoped (`tenant_id` + Composite FKs + RLS) | Triple-layer defence; `SET LOCAL` fail-closed |
| `ADR-007` | Server-Side RBAC + ABAC + Purpose-Gated Clinical | Deny-by-default; credential expiry + SoD checks |
| `ADR-008` | Immutable Double-Entry Ledger (Kobo `BIGINT`) | Zero floats; `DEBIT == CREDIT` trigger; reversals only |
| `ADR-009` | Adapter-Based, Feature-Flagged Integrations | Vendor-neutral PSP/SMS/email; unapproved flags `false` |
| `ADR-010` | Private S3 + Malware Scan + Signed URLs | Zero public ACLs; quarantine → ClamAV → expiring URL |
| `ADR-011` | Dashboard Read Models & Scoped Caching | `tenant:role:scope:filterHash` Redis keys + `last_updated_at` |
| `ADR-012` | Defer K8s, Kafka & Data Warehouse | Re-evaluate only on measured scaling triggers |

---

## 11. Technology Recommendation (`DEC-013` — `PROPOSED`)

Full matrix and rejected alternatives: [`TECH_STACK_RECOMMENDATION.md`](../07-system-architecture/TECH_STACK_RECOMMENDATION.md). Pin active LTS / maintained stable releases at Phase 1/2 kickoff (no fabricated pricing quoted here; verify live vendor tiers at provisioning).

| Layer | Proposed Selection | Notes |
|---|---|---|
| **Language / Monorepo** | **TypeScript (strict)** + **pnpm workspaces** (Node `22.x LTS` line) | Single language across Web, API, Workers & generated OpenAPI types |
| **Web Frontend** | **Next.js (App Router)** + **React** + **Tailwind CSS** + **Radix UI** + **TanStack** (Query/Table/Virtual) + **RHF + Zod** | SSR speed for 3G, accessible headless base, cache wipe on tenant switch |
| **PWA Layer** | **Web App Manifest + minimal Service Worker** (`ADR-004`) | Static-shell caching only; **zero** clinical API responses cached |
| **Backend API** | **NestJS on Fastify adapter** + **OpenAPI 3.1** (`openapi-typescript`) | Enforces `M01`–`M12` module boundaries, DI guards & contract sync |
| **Database & ORM** | **PostgreSQL 16** + **Drizzle ORM** *(or Prisma)* + **versioned raw SQL migrations** for RLS/triggers/CHECKs | Confirm Drizzle vs Prisma at Phase 2 start |
| **Cache & Queues** | **Redis 7** (or Valkey 7+) + **BullMQ** | Transactional outbox publisher, retries, backoff, DLQ |
| **Files & AV** | **Private S3-compatible bucket** + **ClamAV worker** (`MalwareScannerPort`) | Chosen per `DEC-017` residency review |
| **Auth & MFA** | **Custom `M01` server-side Auth** (`argon2` Argon2id + HTTP-only sessions + `otplib` TOTP) | Full control over multi-tenant context, MFA gates & instant revoke |
| **Adapters (`ADR-009`)** | **PSP:** Paystack / Monnify / Flutterwave / Remita · **SMS (DND):** Termii / Africa's Talking / Infobip · **Email:** Resend / Postmark / SES / ZeptoMail | Commercial selection deferred (`DEC-014`); hosted checkout only |
| **Testing** | **Vitest** + **Supertest** + **Testcontainers (PG/Redis)** + **Playwright + `@axe-core/playwright`** + **k6** | Real PostgreSQL RLS/lock testing — never SQLite fakes |
| **Observability & CI** | **Pino** (redacted JSON) + **OpenTelemetry** + **Sentry** (scrubbed) · **GitHub Actions** + ESLint/Prettier + **Gitleaks** + **Semgrep/CodeQL** + **Docker** | Non-root minimal images; zero K8s (`ADR-012`) |

---

## 12. Database Architecture

Full design: [`DATABASE_DESIGN.md`](../08-data-and-integrations/DATABASE_DESIGN.md), [`DATA_DICTIONARY.md`](../08-data-and-integrations/DATA_DICTIONARY.md), [`ENTITY_RELATIONSHIP_DIAGRAM.md`](../08-data-and-integrations/ENTITY_RELATIONSHIP_DIAGRAM.md), and [`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md).

- **Engine:** Single shared **PostgreSQL 16** cluster (pooled logical multi-tenancy). Runtime connects as least-privilege **`ally_app_rw`** (`NOBYPASSRLS`, no DDL, no `UPDATE`/`DELETE` on immutable tables). Migrations run via separate **`ally_migrator`** role.
- **Primary Keys, Time & Money:** Time-sortable **UUIDv7** (`uuid`, non-enumerable); **UTC `timestamptz`** everywhere (display converted to `Africa/Lagos` WAT at boundary); **integer minor units `BIGINT` kobo** + ISO-4217 `currency_code` (`CHAR(3)` `'NGN'`) — **zero floats**.
- **Composite Tenant Foreign Keys:** Every tenant-owned parent exposes `UNIQUE (tenant_id, id)`; child FKs reference `(tenant_id, entity_id)` so cross-tenant joins are mathematically impossible.
- **Row-Level Security (`FORCE RLS`):** Enabled and forced on tenant-owned tables with transaction-scoped `SET LOCAL app.current_tenant_id`, `app.current_role`, `app.current_lab_id`, and `app.break_glass_grant_id`. **Fails closed** (`FALSE` / zero rows) when unset; `SET LOCAL` resets automatically on `COMMIT`/`ROLLBACK` for PgBouncer safety.
- **44 Canonical Tables Across 12 Modules:**
  - `M01` (3): `users`, `auth_sessions`, `tenant_memberships`
  - `M02` (3): `tenants`, `institution_org_units`, `tenant_configs`
  - `M03` (3): `programmes`, `programme_versions`, `programme_lab_assignments`
  - `M04` (4): `import_batches`, `students`, `privacy_notices`, `student_authorisations`
  - `M05` (3): `partner_labs`, `lab_locations`, `provider_credentials` *(global pool; visibility strictly gated by `programme_lab_assignments`)*
  - `M06` (3): `slot_templates`, `appointment_slots`, `appointments`
  - `M07` (4): `screening_orders`, `specimens`, `chain_of_custody_events`, `screening_state_events`
  - `M08` (3): `results`, `result_versions`, `result_releases`
  - `M09` (10): `chart_of_accounts`, `fee_schedules`, `invoices`, `payment_transactions`, `webhook_events`, `ledger_journals`, `ledger_entries`, `refund_requests`, `settlement_batches`, `reconciliation_exceptions`
  - `M10` (2): `notification_templates`, `notification_deliveries`
  - `M11` (1): `async_exports`
  - `M12` (5): `audit_events`, `outbox_events`, `support_tickets`, `quality_incidents_capas`, `break_glass_requests`
- **Hard Engine Invariants:** Append-only guard triggers on `screening_state_events`, `chain_of_custody_events`, `student_authorisations`, `result_versions`, `webhook_events`, posted `ledger_journals`, `ledger_entries`, `audit_events`; `SELECT ... FOR UPDATE` + `CHECK (booked_count <= capacity)` + deterministic UUID lock ordering on reschedule; deferred `SUM(debit) == SUM(credit)` trigger; `UNIQUE (provider_code, provider_event_id)`; `version` optimistic concurrency.
- **Retention Classes (`RET-*` — exact statutory years pending legal/tax review `DEC-019`):** `RET-EPHEMERAL`, `RET-OPERATIONAL`, `RET-CLINICAL`, `RET-FINANCIAL`, `RET-AUDIT`, `RET-ACCOUNT` (+ legal-hold override flag).

---

## 13. API Strategy (`/api/v1`)

Full contract: [`API_SPECIFICATION.md`](../08-data-and-integrations/API_SPECIFICATION.md) and [`API_ERROR_STANDARDS.md`](../08-data-and-integrations/API_ERROR_STANDARDS.md).

- **Contract-First:** Versioned REST **`/api/v1`** documented in **OpenAPI 3.1** (breaking changes bump `/api/v2`). Generates typed frontend client and validates runtime responses in CI (`NFR-018`).
- **5 Workspace Bootstrap Endpoints (`FR-048`):** One round-trip per workspace (secondary tabs lazy-load):
  1. `GET /api/v1/student/dashboard` (`STUDENT`)
  2. `GET /api/v1/lab/workbench` (`LAB_*` + MFA)
  3. `GET /api/v1/university/overview` (`UNI_*` + MFA)
  4. `GET /api/v1/ops/overview` (`OPS_*` + MFA — **zero clinical result payloads**)
  5. `GET /api/v1/quality/overview` (`QA_AUDITOR`, `SECURITY_LEAD` + MFA)
- **Pagination, Correlation & Hygiene:** Opaque base64url **keyset cursor pagination** (`?limit=25`, hard max `100`, allowlisted sort/filter keys); `X-Correlation-Id` echoed everywhere; **zero PII, matric numbers, results, or auth tokens in URLs/query strings**; UTC ISO-8601 timestamps; integer `amountKobo`.
- **RFC 9457-Style Error Envelope:** `{type, title, status, code (ERR_*), message, correlationId, timestamp, retryable, details?}` — zero stack traces, SQL, or PHI. **Anti-enumeration rule:** cross-tenant, unassigned-lab, and peer-student ID lookups return **`404 Not Found`** (silent audit logged); role-restricted routes return **`403 Forbidden`** *before* DB lookup.
- **Idempotency & Concurrency:** Mandatory `Idempotency-Key` header (24h replay cache + DB unique constraint; payload mismatch → `409`) on payments, bookings, refunds, bulk commits, and webhooks; `expectedVersion` optimistic concurrency (`409 ERR_CONCURRENCY_STALE`).
- **Webhooks:** `POST /api/v1/webhooks/payments/{provider}` reads raw body bytes, verifies constant-time HMAC signature (fail → `401` + security alert), checks replay window, atomically claims `(provider_code, provider_event_id)` (`200 OK` no-op on duplicates), enqueues balanced ledger posting + outbox notification, returns sub-2s `200 OK`.

---

## 14. Security Baseline

Full controls: [`SECURITY_ARCHITECTURE.md`](../09-security-and-compliance/SECURITY_ARCHITECTURE.md), [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md), [`THREAT_MODEL.md`](../09-security-and-compliance/THREAT_MODEL.md), and [`OBSERVABILITY_ARCHITECTURE.md`](../07-system-architecture/OBSERVABILITY_ARCHITECTURE.md).

- **Deny-by-Default RBAC + Contextual ABAC (`ADR-007`):** Evaluates role + tenant match + active lab assignment + MLSCN credential validity (`FR-022`) + ownership + workflow state + declared access purpose (`FR-050`).
- **13 Canonical Roles (`ROLE_PERMISSION_MATRIX.md`):** `STUDENT`, `LAB_RECEPTION`, `LAB_SCIENTIST_MLS` *(MFA)*, `LAB_DIRECTOR_AUTH` *(MFA)*, `UNI_PROG_ADMIN` *(MFA)*, `UNI_FINANCE_OBSERVER` *(MFA)*, `UNI_CLINICAL_AUTH_VIEWER` *(MFA + purpose)*, `OPS_SUPPORT` *(MFA)*, `OPS_ONBOARDING` *(MFA)*, `OPS_FINANCE` *(MFA)*, `OPS_SUPER_ADMIN` *(MFA, zero blanket clinical read)*, `QA_AUDITOR` *(MFA)*, `SYSTEM_WORKER` *(mTLS/IAM)*.
- **Authentication & Step-Up:** **Argon2id** hashing, short-lived access + rotating refresh tokens (reuse kills token family), immediate session revocation, mandatory **TOTP MFA** (+ single-use hashed recovery codes) for all privileged roles. **Step-up re-auth (`<= 5 min`)** required for `confirmed_positive` / post-release amendments, Break-Glass request/approval, refunds/bank/fee-split changes, privileged role grants, lowering `k`, and student-level bulk exports.
- **Separation of Duties (SoD):** Entry ≠ Authorisation (dual-control); Refund Maker ≠ Checker; Break-Glass Requester ≠ Approver; Admin ≠ Self-Grant; Lab Intake ≠ QA Verifier; Audit Writer ≠ Modifier/Deleter.
- **Private Files & Uploads (`ADR-010`):** Zero public ACLs; opaque UUID keys in encrypted S3-compatible bucket; quarantine prefix → magic-byte/MIME/size check + **ClamAV** scan → promote; **short-lived signed URLs** minted only after live AuthZ check (exports re-check permissions at download).
- **Redacted Logs vs Immutable Audit Trail:** Structured **Pino** JSON logs strip all clinical outcomes, PII, tokens, secrets, bank details, and signed URLs (CI-tested); **separate PostgreSQL `audit_events`** table is append-only (`INSERT`/`SELECT` only for app DB role).
- **Synthetic-Only Rule (`WNT-006`):** Zero production data or real student PII in `local`, `staging`, `demo`, CI, screenshots, or AI coding tools.

---

## 15. Clinical Boundaries (All 15 Non-Negotiable Rules)

Derived from `SRC-001` §3 and [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) §4 — mandatory across every UI screen, API handler, schema constraint, worker, and automated test:

1. AP Care does **not** own or operate laboratories at launch.
2. AP Care does **not** collect or process specimens.
3. AP Care does **not** perform laboratory tests.
4. AP Care does **not** independently interpret, validate, or authorise laboratory results.
5. Independent partner labs and authorised practitioners retain specimen integrity, testing, professional validation, correction, and release responsibility.
6. A preliminary immunoassay positive is **`presumptive`** — **not** a definitive diagnosis.
7. Confirmatory testing (`GC-MS` / `LC-MS/MS` via verified referral lab) **must** be supported; preliminary positives are never labelled definitive.
8. **Zero** automatic expulsion, admission denial, clearance block, or disciplinary action triggered by any screening result.
9. University dashboards default strictly to **aggregate reporting** with small-group suppression (`k`).
10. Student-level access requires a specifically authorised role, documented purpose, MFA, and immutable audit trail.
11. **Zero** revenue, fee, split, incentive, or performance measure may depend on positive or negative outcomes.
12. Every sensitive record access must be appropriately authorised and audited.
13. Result corrections **must** preserve the original version, correction reason, UTC timestamp, and authorising professional.
14. All critical business rules, tenancy, permissions, pricing, and workflow transitions **must** be enforced server-side.
15. Consent/lawful authorisation, disclosure, retention, confirmatory pathway, and release policies require qualified Nigerian legal, clinical, and privacy review **before live processing**.

---

## 16. Testing Requirements

Full strategy: [`TEST_STRATEGY.md`](../10-quality-assurance/TEST_STRATEGY.md), [`TEST_CASE_CATALOG.md`](../10-quality-assurance/TEST_CASE_CATALOG.md), [`SECURITY_TEST_CASES.md`](../10-quality-assurance/SECURITY_TEST_CASES.md), [`ACCESSIBILITY_TESTING.md`](../10-quality-assurance/ACCESSIBILITY_TESTING.md), and [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md).

**9-Layer Testing Pyramid:** (1) Unit → (2) Domain & State Machines → (3) Integration & Concurrency (Testcontainers PG/Redis) → (4) API Contract (OpenAPI 3.1) → (5) E2E Browser (Playwright, 360px/3G) → (6) Security & Tenant Isolation → (7) Performance & Load (`k6`) → (8) Accessibility (WCAG 2.2 AA `axe-core` + manual keyboard/NVDA/TalkBack) → (9) DR & Restore Drills.

**Canonical Test Suites:**
- **`TC-DOM-01`–`25`:** 9-stage lifecycle, invalid transitions, preliminary enum guard, confirmatory routing, zero auto-discipline, MLS dual-control, immutable amendments, booking race, consent gating, credential expiry, `k`-suppression + complementary check, Break-Glass/Ops isolation, CSV formula neutralisation, WAT cutoffs.
- **`TC-FIN-01`–`12`:** Balanced double-entry (`0 kobo` variance), odd-kobo split, browser redirect never proves payment, HMAC tamper rejection, 5× webhook replay idempotency, out-of-order resilience, partial/full refunds with dual control, zero AE-FUNAI defaults, zero raw card fields.
- **`TC-SEC-01`–`22`:** Cross-tenant IDOR, RLS pool reset, student/lab horizontal & vertical escalation, expired MFA/session reuse, `EICAR` malware quarantine, PHI log/URL leak scans, export permission revocation, OWASP checks.
- **`TC-ACC-01`–`10`:** Automated `axe-core`, contrast check (`#54C1C9` ban on light), keyboard trap/focus, screen reader labels, `320px/400%` reflow, plain-English presumptive card check.

### 7 Provisional Load-Test Scenarios (`k6` — `SRC-001` §12)

> [!WARNING]
> **NOT Capacity Promises or SLAs:** Targets below are **provisional engineering test profiles** executed strictly against isolated **Perf/Load Staging** (`X-Ally-Env: synthetic-load` abort guard; deterministic `10,000`-student synthetic seed across `TEN-SYN-A` / `TEN-SYN-B`). Revise targets after measuring real staging telemetry and pilot cohort sizes.

| Test ID | Provisional Scenario | Hard Correctness Gate |
|---|---|---|
| `TC-PERF-01` | `500` simultaneous authenticated sessions (`15 min`) | Zero session swaps/drops; flat memory curve; `< 1%` error target |
| `TC-PERF-02` | `100` mixed API req/s sustained (`15 min`) | Explicit pool/timeout bounds; `EXPLAIN` plans; zero `5xx` spikes |
| `TC-PERF-03` | `2×` burst (`200` req/s × `60 s`) + `5 min` recovery | No crashes/OOM; graceful `429`/backpressure; returns to baseline |
| `TC-PERF-04` | `10,000` synthetic student cohort scale + async export | Index scans only; bounded cursor pagination; exact `< k` suppression |
| `TC-PERF-05` | Final-slot booking contention (`50–100` concurrent hits on `1–3` seats) | **Exact `booked_count == capacity`; ZERO overbooking** (`409` losers) |
| `TC-PERF-06` | Duplicate (`3–5×`) & out-of-order signed PSP webhook replay | **Strictly 1 posted balanced journal per payment; `0 kobo` variance** |
| `TC-PERF-07` | Cross-tenant isolation under load (`100 RPS` + active tamper VUs) | **ZERO cross-tenant row, cache, or export leaks** (`0 / N`) |

---

## 17. Deployment Strategy

Full blueprint: [`DEPLOYMENT_ARCHITECTURE.md`](../07-system-architecture/DEPLOYMENT_ARCHITECTURE.md).

- **Environment Promotion:** `local` (Docker Compose: PG16, Redis 7, MinIO, ClamAV, Mailpit; synthetic seeds) → `staging` / `demo` (prod-like, **100% synthetic + `SYNTHETIC DEMO DATA` banner**, PSP sandbox keys, mock SMS sink) → `production` (**only after Gate B sign-off**; zero shared DB/Redis/S3/secrets with staging; **zero prod dumps downward**).
- **CI/CD Pipeline (GitHub Actions — Hard Merge/Deploy Blocks):** (1) Lint, format & module-boundary check → (2) Typecheck & OpenAPI diff → (3) Unit & domain tests → (4) Testcontainers PG/Redis integration, RLS, race & replay tests → (5) Gitleaks + Semgrep/CodeQL + dep audit → (6) Non-root container build + image scan → Staging auto-deploy → (7) Playwright E2E + `axe-core` + smoke probes → **Manual Approval Gate** → (8) Expand-and-contract migration job (`ally_migrator`) → (9) Rolling deploy + `/health/ready` verification.
- **Zero-Downtime Migrations:** Strict **Expand → Dual-Read/Backfill → Contract** across separate releases with `lock_timeout` and `CREATE INDEX CONCURRENTLY`; never auto-migrate from racing API containers at boot.
- **Secrets, Backups & DR:** Managed Secret Manager / KMS with dual-key rotation windows; encrypted automated DB backups + PITR + versioned S3 buckets; approved RPO/RTO + verified isolated restore drill proving row counts, `SUM(debits) == SUM(credits)`, audit continuity, and file decryption prior to Gate B and quarterly thereafter.

---

## 18. Milestone Sequence (Phases 0–8 — `SRC-001` §17)

```mermaid
flowchart LR
    P0["Phase 0:<br/>Governance, Naming<br/>& DEC-025 Freeze"] --> P1["Phase 1:<br/>Foundations<br/>(Auth, Tenant, RLS, CI)"]
    P1 --> P2["Phase 2:<br/>Core Workflows<br/>(Prog, Onboard, Lab, Sched)"]
    P2 --> P3["Phase 3:<br/>Clinical Safety<br/>(Specimen, CoC, Results)"]
    P3 --> P4["Phase 4:<br/>Finance & Ledger<br/>(Fees, PSP, Webhooks)"]
    P4 --> P5["Phase 5:<br/>Workspaces &<br/>Comms / Exports"]
    P5 --> P6["Phase 6:<br/>QA, Security &<br/>Load Hardening"]
    P6 --> GA{"Gate A:<br/>Synthetic Sandbox<br/>Complete"}
    GA --> GB{"Gate B:<br/>Live Pilot<br/>Go / No-Go"}
    GB --> P7["Phase 7:<br/>Approved Single-<br/>Institution Pilot"]
    P7 --> P8["Phase 8:<br/>Post-Pilot Scale &<br/>Multi-Programme"]
```

| Phase | Core Deliverables | Exit Gate |
|---|---|---|
| **Phase 0 — Pre-Code Governance & Freeze** | Resolve `DEC-001` working-name posture, approve `DEC-008/011/012/013`, confirm `DEC-025` route & `SCR-*` reconciliation, review `ADR-001`–`012`, approve MVP cutline. | Section 20 checklist 100% signed (`NO CODE` before exit) |
| **Phase 1 — Foundations** | Monorepo (`pnpm`, TS strict), Docker local env, CI gates, PG16 + `ally_migrator`/`ally_app_rw`, `M01`/`M02` (`Auth`, MFA, RBAC/ABAC, `FORCE RLS`, `SET LOCAL`), `audit_events`, `outbox_events`, Pino redaction, OpenAPI 3.1 spine, `SYNTHETIC` banner. | Tenant isolation + auth/MFA/RLS CI tests green |
| **Phase 2 — Core Domain Workflows** | `M03` Programme versioning/approvals, `M04` CSV import/matching/eligibility/consent, `M05` Partner labs & credential expiry gate, `M06` Slot templates & `FOR UPDATE` booking/reschedule/attendance. | `TC-DOM-09/10/12/13/19/20/21/23` green |
| **Phase 3 — Clinical Safety Loop** | `M07` Screening orders, pseudonymised specimens, CoC, rejection/recollection, confirmatory referral; `M08` draft entry, MLS single/dual-control auth, confirmatory link, immutable amendments, policy-scoped release (zero auto-discipline). | `TC-DOM-01`–`08/11/17/18` green |
| **Phase 4 — Finance & Double-Entry Ledger** | `M09` configurable kobo fee schedules, server invoices/waivers, vendor-neutral PSP adapter (sandbox), HMAC webhook verification, idempotency, balanced immutable ledger, reconciliation & Maker/Checker refunds. | `TC-FIN-01`–`12` green (`0 kobo` variance) |
| **Phase 5 — 5 Workspaces, Comms & Exports** | `M10` privacy-safe email/SMS/in-app + DLQ; `M11` 5 bootstrap endpoints, `k`-suppressed aggregate analytics, `FR-050` clinical unlock, async exports; `M12` support/appeals, CAPA, Break-Glass; full responsive accessible UI across 50 screens. | All 5 workspaces navigable at `360px` & desktop; `axe-core` clean |
| **Phase 6 — Hardening, Security & Load** | Full `TC-SEC-01`–`22`, `TC-ACC-01`–`10` (+ manual keyboard/screen reader), `TC-PERF-01`–`07` k6 load report on `10,000` synthetic students, OWASP baseline, DR restore drill. | **Gate A (`RELEASE_CHECKLIST.md` Part A)** signed |
| **Phase 7 — Approved Single-Institution Pilot** | Live deployment strictly **after Gate B (`BLK-01`–`BLK-08`)** clears: written MOU, NDPA/DPIA legal opinion, clinical SOPs, MLSCN verification, pentest clean, live PSP test, DR drill, staff training. | Ongoing SLA, incident & KPI review |
| **Phase 8 — Post-Pilot Expansion** | Measured scaling, additional Nigerian tertiary institutions, optional deferred items (`FR-014/028/047`, SIS/LIS adapters behind flags), wellness/infectious/occupational programmes, re-evaluate `ADR-012` triggers. | ADR-backed Phase 2+ charter |

---

## 19. Development Risks

| Risk Ref | Risk Summary | Severity | Mitigation / Owner |
|---|---|---|---|
| `RSK-001` | **Residual trademark, CAC & acronym risk (`AP Care` — post-`Ally Care` pivot, `DEC-001`)** — pending registry clearance; `APC` political acronym collision | **MEDIUM** | Keep brand name configurable in code; prohibit standalone `APC`; obtain CAC/Trademarks Registry clearance (Classes 35, 36, 42, 44) prior to public launch. |
| `RSK-002` | **Policy volatility (NDLEA/FME)** — uneven institutional adoption or policy reversal | **HIGH** | Market on voluntary institutional governance; keep multi-programme schema (`M03`) ready for wellness/occupational pivot. |
| `RSK-003` | **Clinical, privacy, or legal liability** — mislabelling presumptive positives, weak consent, unlawful disclosure | **CRITICAL** | Non-negotiable 15 rules enforced in schema/API/tests; Gate B legal/NDPA/clinical sign-off mandatory before live student data. |
| `RSK-DEV-01` | **Cross-tenant data leak via pooled RLS bug or bad cache key** | **CRITICAL** | `SET LOCAL` + `FORCE RLS` + `NOBYPASSRLS` + composite FKs + scoped Redis keys + `TC-PERF-07` load tamper gate. |
| `RSK-DEV-02` | **Route & screen-ID drift (`DEC-025`)** — broken links/RBAC mismatches across frontend & docs | **MEDIUM** | Reconcile `UX-003`, `UX-004` and `DSN-006` in Phase 0 prior to creating Next.js route groups. |
| `RSK-DEV-03` | **Duplicate payment credit / unbalanced multi-party split** | **HIGH** | Hosted checkout, HMAC + S2S verify, `UNIQUE` event claims, `BIGINT` kobo, deferred `DEBIT == CREDIT` trigger, `TC-FIN-01`–`06`. |
| `RSK-DEV-04` | **Nigerian SMS DND drop-off & flaky 3G UX** | **MEDIUM** | Corporate DND SMS route (`DEC-014`) + email + in-app redundancy; DLQ alerts; lightweight SSR/3G budget (`NFR-015`). |
| `RSK-DEV-05` | **Asset/contrast defects (`DEC-008`, `DEC-009`)** — unreadable UI teal, pixelated JPEG-as-PNG logos | **MEDIUM** | Block raw `#54C1C9` on light surfaces via CI lint/`axe-core`; commission SVG vector masters pre-launch. |
| `RSK-DEV-06` | **Data residency & bootstrapped cloud cost (`DEC-017`)** | **HIGH** | Synthetic low-cost staging now; lock production region only post-NDPA counsel review; avoid K8s/Kafka (`ADR-012`). |
| `RSK-DEV-07` | **Premature scope creep or AI agent rule drift** | **MEDIUM** | Strict MVP cutline (`MVP_DEFINITION.md`); run `ally-development-readiness` and stop-and-confirm phase checkpoints; never paste real PII into AI tools. |

---

## 20. Explicit Conditions for Beginning Implementation

**ZERO application code, `package.json`, `tsconfig.json`, `.sql` migrations, Dockerfiles, or infrastructure resources may be created until EVERY item below is checked and explicitly approved by the Founder / Authorised Lead:**

- [ ] **1. Formal Founder Review of This Handoff (`HND-001`)** and baseline product scope ([`MVP_DEFINITION.md`](../03-product/MVP_DEFINITION.md), [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md)).
- [ ] **2. `DEC-001` Naming Posture Confirmed:** Either IP counsel clears the name **OR** founder explicitly approves proceeding under a temporary internal/codename repo identifier pending legal/CAC clearance (zero public domain/trademark/branding spend).
- [ ] **3. `DEC-008` & `DEC-011` Design Decisions Approved:** Accessible WCAG 2.2 AA tokens (`#1D6F77` / `#5E5399` or approved substitutes) and self-hosted font/icon selections signed off.
- [ ] **4. `DEC-012` & `DEC-013` Architecture & Tech Stack Approved:** Modular monolith (`ADR-001`–`012`), responsive web + selective PWA, TypeScript stack, and **Drizzle ORM vs Prisma ORM** selection explicitly confirmed.
- [ ] **5. `DEC-025` Cross-Doc Route & Screen Reconciliation Completed:** Single canonical route convention (`/institution/*` vs `/university/*`; `/auth/sign-in` vs `/auth/login`) and unified `SCR-*` mapping updated across `UX-003`, `UX-004`, and `DSN-006`.
- [ ] **6. Synthetic-Only Non-Prod Commitment Confirmed:** Team acknowledges zero real student/lab/PSP live data enters dev, staging, demos, screenshots, or AI coding tools (`WNT-006`).
- [ ] **7. Phase 1 Repository Kickoff Authorisation Issued:** Explicit written go-ahead from Founder to start **Phase 1 Foundations only** using [`INITIAL_CODEX_PROMPT.md`](INITIAL_CODEX_PROMPT.md) or [`INITIAL_ANTIGRAVITY_PROMPT.md`](INITIAL_ANTIGRAVITY_PROMPT.md) with stop-and-confirm checkpoints between phases.

> **Separate Downstream Gate (Before ANY Live Student Data):** Passing Section 20 unlocks **Phase 1–6 engineering on 100% synthetic data only**. Onboarding a real institution or ingesting a single real student record remains **hard-blocked** until **Gate B** (`BLK-01`–`BLK-08`: written pilot MOU, NDPA 2023/GAID counsel opinion + DPIA, clinical/lab SOPs + confirmatory policy, MLSCN partner verification, security pentest clean, live PSP check, DR restore drill, operational training) is formally signed off.
