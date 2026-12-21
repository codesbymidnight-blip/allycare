# AP Care — Source Document Register

| Field | Value |
|---|---|
| **Document ID** | `FND-001` |
| **Status** | `APPROVED` (Baseline Register of Supplied Sources) |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Establishment Team |
| **Source References** | `SRC-001`, `SRC-002` |
| **Dependencies** | None (Primary Root Register) |

---

## 1. Purpose

This register catalogues every original source material supplied at project establishment, documents its preservation location, verifies file integrity (byte size and dimensions where applicable), notes discrepancies, contradictions, and missing references, and maps which downstream documents rely on each source.

All product, brand, architecture, governance, and handoff documents must reference these source identifiers (`SRC-001`, `SRC-002`, or `EXT-xxx` for external research recorded in [RESEARCH_SOURCE_REGISTER.md](../01-market-research/RESEARCH_SOURCE_REGISTER.md)).

---

> [!NOTE]
> **Working Name Transition (`DEC-001`, 2026-12-21):** Both preserved source originals (`SRC-001`, `SRC-002`) carry the initial working name **`Ally Care`**. Following comparative naming and conflict research against BAS Group's `ALLYCare` / `ALLY Healthcare Limited`, the active project working name transitioned to **`AP Care`** *(proposed entity: `AP Care Health Technologies Limited`, pending CAC & Nigerian Trademarks Registry clearance)*. Original files inside `source-materials/` remain **100% untouched** per preservation policy. See [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md).

## 2. Supplied Primary Source Materials

| Source ID | Original Filename | Preserved Path | Type | Size (Bytes) | Version / Date | Role & Authority |
|---|---|---|---|---:|---|---|
| `SRC-001` | `Ally_Care_Technical_Architecture_and_Implementation_Brief.docx` | [`source-materials/original-documents/Ally_Care_Technical_Architecture_and_Implementation_Brief.docx`](../../source-materials/original-documents/Ally_Care_Technical_Architecture_and_Implementation_Brief.docx) | DOCX (8 pages, 20 sections + Important limitation) | 47,874 | Version 1.0 \| 3 December 2026 | **Primary technical and product planning source of truth.** Defines ownership direction, market, operating model, non-negotiable clinical/business rules, 5 workspaces, 12 domain modules, clean architecture, workflow state machine, finance rules, provisional load profile, security/privacy, UX, roadmap, and unresolved decisions. |
| `SRC-002` | `ally_care_brand_identity.zip` | [`source-materials/original-documents/ally_care_brand_identity.zip`](../../source-materials/original-documents/ally_care_brand_identity.zip) | ZIP Archive (9 files) | 6,978,646 | Baseline Rebrand Package | **Primary visual identity and brand asset source.** Preserved intact in archive form and extracted to [`source-materials/brand-assets/`](../../source-materials/brand-assets/). |

---

## 3. Extracted Brand Identity Contents (`SRC-002`)

| Asset ID | Extracted Path | Actual Encoding / Dimensions | Size (Bytes) | Visual Description & Status |
|---|---|---|---:|---|
| `SRC-002-01` | [`source-materials/brand-assets/BRAND_GUIDELINES.md`](../../source-materials/brand-assets/BRAND_GUIDELINES.md) | UTF-8 Markdown | 833 | Starting brand reference listing 6 hex colors and asset inventory. |
| `SRC-002-02` | [`source-materials/brand-assets/logos/ally_care_logo_rebrand.png`](../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png) | PNG, 1024×1024 px | 1,419,787 | **Primary rebranded logo:** 8-point folded-ribbon knot framing a negative-space cross; stacked two-tone wordmark (`Ally` Deep Indigo, `Care` Turquoise Teal) + tagline `Coordinated Campus Healthcare` in Charcoal. |
| `SRC-002-03` | [`source-materials/brand-assets/icons/ally_care_app_icon_favicon.png`](../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png) | PNG, 1024×1024 px | 1,464,941 | **App icon / favicon:** Simplified 4-arm folded-ribbon cross in Turquoise Teal & Muted Lavender framing a crisp white medical cross inside a Deep Indigo rounded squircle. |
| `SRC-002-04` | [`source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png) | **JPEG payload (`.png` ext.)**, 1344×756 px | 465,243 | **Hero banner:** Soft Off-White (`#F4F7FB`) subtle grid, solid Deep Indigo `Ally Care`, teal accent bar, `Coordinated Campus Healthcare`, diagonal folded ribbons with cross-in-diamond nodes. |
| `SRC-002-05` | [`source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png`](../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png) | **JPEG payload (`.png` ext.)**, 1344×756 px | 726,105 | **4-panel motif & pattern sheet:** (1) Light folded-ribbon cross tessellation, (2) Multi-line teal-to-indigo wave contours, (3) Translucent hexagonal/shield loops, (4) `#272968` dark-surface thin-line cross tessellation. |
| `SRC-002-06` | [`source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png`](../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png) | **JPEG payload (`.png` ext.)**, 1344×756 px | 645,856 | **Indoor signage mockup:** Acrylic/brushed-metal wall sign and Deep Indigo directional totem reading `Check-In & Coordination`. |
| `SRC-002-07` | [`source-materials/brand-assets/initial_concepts/ally_care_logo_v1.png`](../../source-materials/brand-assets/initial_concepts/ally_care_logo_v1.png) | PNG, 1024×1024 px | 1,312,088 | *Superseded historical concept:* Overlapping rounded-diamond cross mark. Retain for archive reference only; do not use in product UI. |
| `SRC-002-08` | [`source-materials/brand-assets/initial_concepts/ally_care_banner_v1.png`](../../source-materials/brand-assets/initial_concepts/ally_care_banner_v1.png) | **JPEG payload (`.png` ext.)**, 1344×756 px | 514,112 | *Superseded historical concept:* Earlier braided-ribbon banner. Retain for archive reference only. |
| `SRC-002-09` | [`source-materials/brand-assets/initial_concepts/shared_motif_pattern_sheet_v1.png`](../../source-materials/brand-assets/initial_concepts/shared_motif_pattern_sheet_v1.png) | **JPEG payload (`.png` ext.)**, 1344×756 px | 853,232 | *Superseded historical concept:* Earlier shared parent-brand motif sheet. Retain for archive reference only. |

---

## 4. Source Audit Findings: Gaps, Discrepancies, and Contradictions

| Finding ID | Category | Observation | Impact & Required Action | Decision Ref |
|---|---|---|---|---|
| `SRC-GAP-001` | **Missing Referenced File** | `SRC-001` Section 20 references a separate file named `Ally_Care_Codex_Antigravity_Master_Prompt.md`. This file was **not included** in the supplied materials. | Replacement copy-ready agent prompts are authored in [`docs/15-development-handoff/INITIAL_CODEX_PROMPT.md`](../15-development-handoff/INITIAL_CODEX_PROMPT.md) and [`INITIAL_ANTIGRAVITY_PROMPT.md`](../15-development-handoff/INITIAL_ANTIGRAVITY_PROMPT.md), anchored to the established documentation suite. | `DEC-015` |
| `SRC-GAP-002` | **No Vector Masters / Mislabelled File Encodings** | `SRC-002` contains **no SVG, EPS, AI, or PDF vector masters**, and 5 of 8 `.png` files actually contain JPEG-encoded image payloads (lack transparency, lossy compression). | Original files are preserved untouched per source-handling rules. Before production web/print launch, a brand designer must produce clean SVG vector masters and transparent PNG exports. | `DEC-009` |
| `SRC-DISC-001` | **Logo Geometry Divergence** | Three slightly different cross/ribbon geometries appear across `SRC-002`: (a) 8-point folded-ribbon knot in `ally_care_logo_rebrand.png`, (b) simplified 4-arm folded-ribbon cross in `ally_care_app_icon_favicon.png`, and (c) 4-loop interwoven cross in `ally_care_indoor_signage_mockup.png`. | Standardise one master primary mark + one explicitly approved simplified optical-size favicon/app-icon mark. Treat signage mockup as visual mood/context only until vector master is approved. | `DEC-009` |
| `SRC-DISC-002` | **Wordmark Colour Divergence** | Primary logo uses two-tone wordmark (`Ally` Deep Indigo `#3B3E95`, `Care` Turquoise Teal `#54C1C9`), whereas hero banner and signage mockup render `Ally Care` in solid Deep Indigo `#3B3E95` (or white on dark surface). | Document explicit rules in [`LOGO_USAGE.md`](../05-brand-and-design/LOGO_USAGE.md): light backgrounds should prefer solid Deep Indigo or dark-surface reversal for small/UI legibility, reserving two-tone only where large display scale is met. | `DEC-009` |
| `SRC-DISC-003` | **Tagline vs. Expansion Scope** | `SRC-002` uses tagline `Coordinated Campus Healthcare`. `SRC-001` Section 2 specifies initial tertiary-institution launch but planned expansion into general wellness, infectious disease, occupational, and pre-employment screening. | `Coordinated Campus Healthcare` is accurate for Phase 1 tertiary launch; record a brand-architecture decision for whether to evolve the tagline when expanding beyond campus markets. | `DEC-010` |
| `SRC-DISC-004` | **Accessibility Contrast Conflict** | `SRC-002-01` designates Turquoise Teal `#54C1C9` as Secondary colour. On `#FFFFFF` or `#F4F7FB`, `#54C1C9` achieves only ~2.1:1 contrast ratio, failing WCAG 2.2 AA (4.5:1 normal text, 3:1 large text/UI components). On Dark Indigo `#272968`, it achieves ~6.8:1 (passes AA/AAA). | Preserve `#54C1C9` untouched for brand accents, graphics, borders, and text on dark surfaces (`#272968`). Propose a `PROPOSED` darker UI text token (`#1D6F77`) for teal text/links on light canvases pending founder approval. | `DEC-008` |
| `SRC-CONFLICT-001` | **Legacy Working Name Conflict (`ALLYCare` / BAS Group) → Transition to `AP Care`** | `SRC-001` originally proposed `Ally Care Health Technologies Limited` (subject to CAC/name clearance). External research confirmed an active Nigerian platform **`ALLYCare` / `ALLY Care`** (BAS Group) and **`ALLY Healthcare Limited`** (`allyhealthcare.ng`). Comparative research also evaluated `ap Care - App` and `Ally Partner Care` — both rejected. | **Transitioned to working product name `AP Care`** (`DEC-001` updated to `PROPOSED — PENDING CAC & TRADEMARK CLEARANCE`). Keep `SRC-001`/`SRC-002` untouched; replace legacy `Ally Care` wordmark text with `AP Care` during `DEC-009` SVG vectorisation. Never abbreviate to standalone `APC`. See [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md). | `DEC-001`, `DEC-009` |
| `SRC-DISC-005` | **Internal Reference to AE-FUNAI Pricing** | `SRC-001` Sections 2 and 9 explicitly warn *not* to treat historic AE-FUNAI proposed `₦30,000` component or `30/70` programme split as national defaults or hardcoded rules. | All business, product, and database specifications strictly forbid hardcoding historic AE-FUNAI figures; pricing is institution- and programme-specific via configurable fee schedules. | `DEC-004` |

---

## 5. Source Authority Hierarchy

When resolving ambiguities across this workspace, apply this precedence order:

1. **Applicable Nigerian law, regulation, and qualified legal/clinical sign-off** (overrides everything).
2. **Explicit Founder-Approved Decisions** in [`docs/14-governance/DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md) with status `APPROVED`.
3. **`SRC-001`** (`Ally_Care_Technical_Architecture_and_Implementation_Brief.docx`, v1.0, 3 Dec 2026) — primary product, operating model, clinical boundary, and architecture brief.
4. **`SRC-002`** (`ally_care_brand_identity.zip` + `BRAND_GUIDELINES.md`) — primary visual identity baseline.
5. **External verified research** logged in [`docs/01-market-research/RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md).
6. **Proposed recommendations** authored in this documentation suite (marked `PROPOSED` until founder/lead approval).

---

## 6. Downstream Mapping

| Source | Primary Consuming Document Sections |
|---|---|
| `SRC-001` Sections 1–3 (Executive direction, decisions, boundaries) | `00-foundation/PROJECT_CHARTER.md`, `02-business-strategy/*`, `03-product/*`, `09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md` |
| `SRC-001` Section 4 (5 workspaces) | `03-product/*`, `04-user-experience/*`, `05-brand-and-design/SCREEN_INVENTORY.md` |
| `SRC-001` Sections 5–7 (Clean architecture, tenancy, 12 modules) | `07-system-architecture/*`, `08-data-and-integrations/*`, `09-security-and-compliance/ROLE_PERMISSION_MATRIX.md` |
| `SRC-001` Sections 8–9 (Screening workflow, payments & ledger) | `04-user-experience/WORKFLOW_SPECIFICATIONS.md`, `08-data-and-integrations/PAYMENT_ARCHITECTURE.md`, `FINANCIAL_LEDGER_DESIGN.md` |
| `SRC-001` Sections 10–12 (Dashboards, resilience, load profile) | `07-system-architecture/*`, `10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md` |
| `SRC-001` Sections 13–14 (API, integrations, security & privacy) | `08-data-and-integrations/API_SPECIFICATION.md`, `INTEGRATION_STRATEGY.md`, `09-security-and-compliance/*` |
| `SRC-001` Section 15 (UX & visual design requirements) | `05-brand-and-design/*` |
| `SRC-001` Sections 16–19 (Testing, roadmap, open decisions, artefacts) | `10-quality-assurance/*`, `13-delivery-roadmap/*`, `14-governance/*`, `15-development-handoff/*` |
| `SRC-002` (Brand guidelines + visual assets) | `05-brand-and-design/*`, `references/design-references/README.md` |
