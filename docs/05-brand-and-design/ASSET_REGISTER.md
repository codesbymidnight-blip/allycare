# AP Care — Brand & Design Asset Register

| Field | Value |
|---|---|
| **Document ID** | `BRD-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Design Operations & Governance Lead |
| **Source References** | `SRC-001` (Section 15), `SRC-002` (Original archive + 9 extracted files) |
| **Dependencies** | [`../00-foundation/source-register.md`](../00-foundation/source-register.md), [`LOGO_USAGE.md`](LOGO_USAGE.md), [`../../references/design-references/README.md`](../../references/design-references/README.md) |

---

## 1. Purpose

Per `SRC-001` Section 15, every visual, typographic, iconographic, photographic, and brand asset used by **AP Care** must be formally registered with provenance, licensing/terms, technical encoding, status, and accessibility alt text. Unregistered, hotlinked, AI-hallucinated, or unverified assets are **prohibited** in product builds, documentation, and external collateral. *(Note: preserved `SRC-002` raster files still display the legacy `Ally Care` wordmark; updated `AP Care` SVG masters are tracked under `AST-REQ-001` / `DEC-009`.)*

---

## 2. Supplied Primary Source Archives & Brand Assets (`SRC-002`)

| Asset ID | Path | Source | Creator | Licence / Terms | Retrieval Date | Dimensions / Encoding (Size) | Intended Use | Status | Alt Text |
|---|---|---|---|---|---|---|---|---|---|
| `AST-SRC-001` | [`../../source-materials/original-documents/ally_care_brand_identity.zip`](../../source-materials/original-documents/ally_care_brand_identity.zip) | `SRC-002` (Founder-supplied) | Ally Partners / commissioned asset creator *(exact individual not disclosed in source)* | Internal project baseline; full IP assignment & trademark clearance pending `DEC-001` | `2026-12-21` *(audit date; original creation date not disclosed)* | ZIP Archive, 9 files (`6,978,646` bytes) | Master archive preservation — do not modify | `PRESERVED — ARCHIVE` | N/A (binary archive) |
| `AST-DOC-001` | [`../../source-materials/brand-assets/BRAND_GUIDELINES.md`](../../source-materials/brand-assets/BRAND_GUIDELINES.md) | `SRC-002-01` | Ally Partners | Internal project reference | `2026-12-21` | UTF-8 Markdown (`833` bytes) | Starting palette hex codes & package index | `ACTIVE — REFERENCE` | N/A (text document) |
| `AST-LOG-001` | [`../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png`](../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png) | `SRC-002-02` | Ally Partners *(creator metadata absent)* | Internal baseline; pending IP/CAC clearance (`DEC-001`) & vector redraw (`DEC-009`) | `2026-12-21` | PNG, `1024×1024 px`, opaque white bg (`1,419,787` bytes) | Primary stacked logo reference (awaiting transparent SVG master) | `REFERENCE ONLY — NEEDS VECTOR` | "Ally Care logo: interwoven 8-point folded-ribbon knot in deep indigo, turquoise teal, and muted lavender framing a negative-space cross, above the words Ally Care and Coordinated Campus Healthcare." |
| `AST-ICO-001` | [`../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png`](../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png) | `SRC-002-03` | Ally Partners *(creator metadata absent)* | Internal baseline; pending `DEC-001` & `DEC-009` | `2026-12-21` | PNG, `1024×1024 px`, opaque white corners (`1,464,941` bytes) | App icon & favicon reference (awaiting transparent ICO/SVG/maskable exports) | `REFERENCE ONLY — NEEDS VECTOR` | "Ally Care app icon: simplified 4-arm folded-ribbon cross in turquoise teal and muted lavender framing a white medical cross on a deep indigo rounded square." |
| `AST-BAN-001` | [`../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png) | `SRC-002-04` | Ally Partners *(creator metadata absent)* | Internal baseline; pending `DEC-001` & `DEC-009` | `2026-12-21` | **JPEG payload (`.png` ext.)**, `1344×756 px` (`465,243` bytes) | Hero banner visual direction — solid Deep Indigo wordmark + diagonal ribbon graphics | `REFERENCE ONLY — MISLABELLED JPEG` | "Ally Care hero banner showing the title Ally Care, a turquoise accent bar, and the tagline Coordinated Campus Healthcare beside diagonal folded ribbons with cross-in-diamond nodes on a soft off-white grid." |
| `AST-MOT-001` | [`../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png`](../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png) | `SRC-002-05` | Ally Partners *(creator metadata absent)* | Internal baseline; pending `DEC-009` SVG tiling | `2026-12-21` | **JPEG payload (`.png` ext.)**, `1344×756 px` (`726,105` bytes) | 4-panel brand pattern reference (light cross tile, wave contours, hex/shield loops, dark indigo cross grid) | `REFERENCE ONLY — MISLABELLED JPEG` | "Four-panel Ally Care motif sheet displaying a light folded-ribbon cross tessellation, teal-to-indigo wave contours, translucent hexagonal shield loops, and a dark indigo thin-line cross pattern." |
| `AST-SGN-001` | [`../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png`](../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png) | `SRC-002-06` | Ally Partners *(creator metadata absent)* | Internal visual moodboard only — do NOT print/fabricate prior to `DEC-001` | `2026-12-21` | **JPEG payload (`.png` ext.)**, `1344×756 px` (`645,856` bytes) | Environmental moodboard & dark-surface totem inspiration | `MOODBOARD ONLY — DIVERGENT MARK` | "Illustrative indoor signage mockup featuring an acrylic and brushed-metal Ally Care wall sign and a deep indigo directional totem reading Check-In & Coordination." |
| `AST-ARC-001` | [`../../source-materials/brand-assets/initial_concepts/ally_care_logo_v1.png`](../../source-materials/brand-assets/initial_concepts/ally_care_logo_v1.png) | `SRC-002-07` | Ally Partners *(historical concept)* | Archive only | `2026-12-21` | PNG, `1024×1024 px` (`1,312,088` bytes) | Historical audit trail only — **do not use** | `SUPERSEDED — DO NOT USE` | "Superseded initial concept v1 logo (archive reference only)." |
| `AST-ARC-002` | [`../../source-materials/brand-assets/initial_concepts/ally_care_banner_v1.png`](../../source-materials/brand-assets/initial_concepts/ally_care_banner_v1.png) | `SRC-002-08` | Ally Partners *(historical concept)* | Archive only | `2026-12-21` | **JPEG payload (`.png` ext.)**, `1344×756 px` (`514,112` bytes) | Historical audit trail only — **do not use** | `SUPERSEDED — DO NOT USE` | "Superseded initial concept v1 banner (archive reference only)." |
| `AST-ARC-003` | [`../../source-materials/brand-assets/initial_concepts/shared_motif_pattern_sheet_v1.png`](../../source-materials/brand-assets/initial_concepts/shared_motif_pattern_sheet_v1.png) | `SRC-002-09` | Ally Partners *(historical concept)* | Archive only | `2026-12-21` | **JPEG payload (`.png` ext.)**, `1344×756 px` (`853,232` bytes) | Historical audit trail only — **do not use** | `SUPERSEDED — DO NOT USE` | "Superseded initial concept v1 motif pattern sheet (archive reference only)." |

---

## 3. Required Future Assets (Not Yet Supplied / Missing)

These assets must be produced or sourced **after** `DEC-001` naming clearance and **before** production launch:

| Planned Asset ID | Deliverable | Source / Licensing Requirement | Owner / Gate | Status |
|---|---|---|---|---|
| `AST-REQ-001` | Master SVG logo suite rendered with updated **`AP Care`** wordmark (horizontal, stacked, reversed, monochrome, 8pt symbol, 4-arm icon, maskable PWA) | Commissioned vector work with signed IP assignment deed | Brand Designer / `DEC-009` | `MISSING — ACTION REQUIRED` |
| `AST-REQ-002` | True-format favicon & app-icon pack (`favicon.ico`, `180/192/512px` transparent PNGs, Open Graph `1200×630` WebP) | Generated from `AST-REQ-001` | Brand Designer / `DEC-009` | `MISSING — ACTION REQUIRED` |
| `AST-REQ-003` | Seamless SVG pattern tiles (Panels 1–4) | Generated from `AST-REQ-001` | Brand Designer / `DEC-009` | `MISSING — ACTION REQUIRED` |
| `AST-REQ-004` | Self-hosted variable fonts: `Plus Jakarta Sans` (or `Inter`) & `JetBrains Mono` (WOFF2 subset) | SIL Open Font License 1.1 (verify licence text stored alongside font package) | Frontend Lead / `DEC-011` | `PROPOSED — NOT YET BUNDLED` |
| `AST-REQ-005` | UI Icon Library (`Lucide`, stroke icons) | MIT License | Frontend Lead / `DEC-011` | `PROPOSED — NOT YET BUNDLED` |
| `AST-REQ-006` | Clean, calm empty-state spot illustrations (scheduling, results awaiting, zero queue, network offline) | Original commissioned SVG matching brand palette — zero stigma imagery | Design Lead / Post-MVP Prep | `NOT STARTED` |
| `AST-REQ-007` | Partner tertiary institution logos & verified lab logos (tenant-uploaded) | Written institutional/partner logo-use permission per MOU/contract | Ops / Legal per tenant | `TENANT-SUPPLIED ONLY` |

---

## 4. Explicitly Prohibited Asset Categories

Never add, generate, embed, or hotlink any of the following without explicit legal sign-off and verified registration here:

1. **Fabricated University Seals / Crests:** Do not mock up or invent Nigerian university, polytechnic, or college emblems (including AE-FUNAI or pilot prospects) without written authorisation.
2. **Government & Regulatory Emblems:** Strictly **prohibited** to display NDLEA, Federal Ministry of Education, Federal Ministry of Health, NUC, NBTE, NCCE, NDPC, or MLSCN seals/logos implying endorsement, partnership, certification, or API integration.
3. **Fake Accreditation / Security Badges:** Do not place "ISO 27001 Certified", "SOC 2", "NDPA Compliant", or "MLSCN Accredited Platform" trust badges unless formally audited and legally certified for the specific entity.
4. **Fabricated Partner Lab or Payment Gateway Marks:** Only display authentic Paystack/Flutterwave/bank or partner laboratory marks under their published merchant/partner terms.
5. **Stock or AI-Generated Human Portraits Presented as Real People:** Never label synthetic or stock faces as named doctors, lab scientists, students, or university VCs.
6. **Stigmatising or Law-Enforcement Imagery:** No syringes, blood drops, urine sample cups, handcuffs, police sirens, mugshot silhouettes, or distressed patient photos.
7. **Unlicensed Hotlinked Images / Random CDNs:** Zero external hotlinking (`imgur`, unverified Google Images, random Unsplash URLs without recorded licence & local self-hosting).

---

## 5. Asset Lifecycle & Remediation Workflow

```mermaid
flowchart LR
    Gate["DEC-001: CAC & Trademark Clearance"]
    Commission["Commission Vector Master & IP Assignment"]
    Audit["Technical & A11y Audit (SVG / Alpha / Contrast / Alt Text)"]
    Register["Log Entry in ASSET_REGISTER.md"]
    Deploy["Approved Production Build Asset Folder"]

    Gate --> Commission --> Audit --> Register --> Deploy
```

---

## 6. Governance Note on Existing Files

Per repository source-preservation policy:
- Original files in [`../../source-materials/`](../../source-materials/) must **never** be renamed, overwritten, converted in place, or deleted — even where `.png` extensions contain JPEG payloads.
- Derivative production exports (SVGs, optimised WebPs, true PNGs) will live in a separate application assets directory once development is authorised.
