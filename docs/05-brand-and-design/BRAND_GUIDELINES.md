# AP Care — Brand Guidelines

| Field | Value |
|---|---|
| **Document ID** | `BRD-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Brand & Design Lead |
| **Source References** | `SRC-001` (Section 15), `SRC-002` (`BRAND_GUIDELINES.md` + 8 visual assets) |
| **Dependencies** | [`BRAND_STRATEGY.md`](BRAND_STRATEGY.md), [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md), [`LOGO_USAGE.md`](LOGO_USAGE.md), [`ASSET_REGISTER.md`](ASSET_REGISTER.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

---

## 1. Purpose & Scope

This document is the unified day-to-day brand book for **AP Care** *(endorsed as **`AP Care — an Ally Partners platform`**; working brand name pending formal `DEC-001` CAC/trademark clearance)*. It translates the supplied visual baseline (`SRC-002`) into enforceable rules for product design, marketing collateral, student communications, institutional proposals, and documentation.

### Canonical Naming & Casing Rules (`DEC-001`)
- **Always write:** **`AP Care`** (two words, capital `AP`, capital `Care`; `APCare` only inside domains/handles where spaces are invalid).
- **SMS Sender ID:** `AP Care` (7 characters — fits Nigeria's 11-character alphanumeric limit).
- **App-Store Title (future native apps only):** `AP Care — Campus Health` or `AP Care by Ally Partners` (to differentiate from unrelated global apps).
- **Prohibited Variants:** Never use `ap Care - App`, `Ally Partner Care`, legacy `Ally Care` *(except when quoting `SRC-001`/`SRC-002` historical filenames)*, or standalone **`APC`** *(political party / `APC Cares` association in Nigeria)*.
- **Parent Endorsement:** Use `Ally Partners` strictly as the parent organisation endorsement (*"AP Care by Ally Partners"*).

For deep technical detail, consult the companion specifications:
- Positioning & voice → [`BRAND_STRATEGY.md`](BRAND_STRATEGY.md)
- Palette math, motifs, geometry & surface hierarchy → [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md)
- Logo lockups, clearspace, sizing & vector remediation → [`LOGO_USAGE.md`](LOGO_USAGE.md)
- Verified asset inventory & provenance → [`ASSET_REGISTER.md`](ASSET_REGISTER.md)
- Product UI tokens & components → [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md)

---

## 2. Supplied Core Colour Palette (`SRC-002` — Preserved Untouched)

These six hex values come directly from `SRC-002` ([`source-materials/brand-assets/BRAND_GUIDELINES.md`](../../source-materials/brand-assets/BRAND_GUIDELINES.md)) and **must remain untouched** as the core brand palette:

| Swatch Name | Hex | Role in Brand (`SRC-002`) | Primary Permitted Use |
|---|---|---|---|
| **Deep Indigo** | `#3B3E95` | Primary | Brand wordmark, primary CTA buttons, active navigation, key headings, app icon container |
| **Turquoise Teal** | `#54C1C9` | Secondary | Brand accent bars, ribbon motifs, illustrations, icons/text **on Dark Indigo (`#272968`) only** |
| **Muted Lavender** | `#7A6FB8` | Supporting | Secondary ribbon layer, decorative patterns, chart series, borders/icons (large/graphic use) |
| **Dark Indigo** | `#272968` | Deep Surface | Dark sidebar/nav shells, high-trust signage totems, hero dark cards, footer surfaces |
| **Charcoal** | `#333333` | Neutral Text | Primary body copy, table values, labels, headings on light canvases |
| **Soft Off-White** | `#F4F7FB` | Light Canvas | Primary workspace app canvas, hero grid backdrop, subtle section alternation |

> [!CAUTION]
> **Mandatory Accessibility Rule (`DEC-008`):** Raw Turquoise Teal (`#54C1C9`) yields **2.13:1** contrast on `#FFFFFF` and **1.98:1** on `#F4F7FB` — **it FAILS WCAG 2.2 AA** for normal text (`4.5:1`), large text (`3.0:1`), and non-text UI controls (`3.0:1`). Raw Muted Lavender (`#7A6FB8`) yields **4.38:1** on `#FFFFFF` and **4.08:1** on `#F4F7FB` — **borderline/fails normal text (`4.5:1`)**. Never use `#54C1C9` or `#7A6FB8` for body text, links, badges, or focus rings on light backgrounds. Use the `PROPOSED` accessible extensions defined in [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md) and [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md) (`#1D6F77` teal text, `#5E5399` lavender text).

---

## 3. Logo & Mark Quick Reference

- **Primary Mark:** 8-point folded-ribbon knot framing a negative-space cross ([`ally_care_logo_rebrand.png`](../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png)).
- **Small Optical Mark / Favicon:** Simplified 4-arm folded-ribbon cross inside a Deep Indigo `#3B3E95` rounded squircle ([`ally_care_app_icon_favicon.png`](../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png)).
- **Wordmark:** Use **solid Deep Indigo `#3B3E95`** on light surfaces for UI headers and small locks (better legibility/contrast); reserve the **two-tone `AP` (`#3B3E95`) / `Care` (`#54C1C9`)** version strictly for large display placements or pending designer vector approval (`DEC-009`). On `#272968` Dark Indigo, render wordmark in `#FFFFFF`. *(Note: supplied `SRC-002` raster assets still show legacy `Ally Care` text and will be updated to `AP Care` during `DEC-009` SVG vectorisation.)*
- **Superseded Concepts:** Never use assets inside `source-materials/brand-assets/initial_concepts/` in any live product, mock, or presentation.
- **Full Rules:** See [`LOGO_USAGE.md`](LOGO_USAGE.md).

---

## 4. Typography (`PROPOSED` — `DEC-011`)

`SRC-002` specifies **no font files or named typefaces**. Until the founder approves `DEC-011`, the following **variable, web-safe, internationally legible** pairing is `PROPOSED` for Nigerian institutional healthcare interfaces (supporting Nigerian Naira `₦`, crisp tabular numerals, and strong legibility on budget Android screens):

| Role | Proposed Typeface | Fallback Stack | Purpose |
|---|---|---|---|
| **UI & Display Sans** | `Plus Jakarta Sans` *(alternative: `Inter`)* | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | Headings, navigation, body copy, forms, buttons, KPI labels |
| **Monospace / Identifiers** | `JetBrains Mono` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | Specimen IDs, booking refs, payment refs, ledger entries, audit hashes, timestamps |

**Why this pairing works:**
- Clean humanist-geometric proportions harmonize with the crisp curves of the folded-ribbon wordmark in `SRC-002`.
- Mandatory `font-variant-numeric: tabular-nums` ensures financial amounts (`₦`), cohort counts, denominators, and timestamps align vertically in tables and dashboards.
- Self-hosted variable WOFF2 subset keeps payload lightweight for Nigerian 3G/4G mobile connections (see [`RESPONSIVE_DESIGN.md`](RESPONSIVE_DESIGN.md)).

---

## 5. Graphic Language & Motif System

The rebranded 4-panel motif sheet ([`ally_care_motif_pattern_sheet_rebrand.png`](../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png)) defines AP Care's signature graphic assets:

| Panel | Visual Pattern | Intended Surface & Opacity | Avoid |
|---|---|---|---|
| **Panel 1 — Cross Tessellation (Light)** | Folded-ribbon cross tile in Indigo, Teal & Lavender on white | Print covers, empty-state card headers, onboarding panels at `4%–8%` opacity | Behind dense tables, forms, or clinical result values |
| **Panel 2 — Wave Contours** | Multi-line teal-to-indigo flowing sine waves | Marketing section dividers, report covers, public hero accents | Inside lab queues or financial ledger screens |
| **Panel 3 — Hexagonal / Shield Loops** | Translucent overlapping shield-hex geometry | Privacy/security explainer banners, consent trust cards (`6%–10%` opacity) | As a fake accreditation or security-certification badge |
| **Panel 4 — Thin-Line Cross (Dark)** | Monoline teal & lavender cross grid on `#272968` Dark Indigo | Dark sidebar/login split panels, certificate headers, signage totems | High-contrast busy backgrounds behind small body text |

Detailed specs appear in [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md).

---

## 6. Photography, Illustration & Visual Honesty Rules

1. **No Fabricated Endorsements or Seals:** Never place mock university crests, NDLEA emblems, Federal Ministry of Education seals, MLSCN badges, or payment-gateway partner logos unless written permission and authentic vector assets exist in [`ASSET_REGISTER.md`](ASSET_REGISTER.md).
2. **No Synthetic Staff / Student Portraits Presented as Real:** Do not use AI-generated or unverified stock portraits to impersonate named doctors, MLS professionals, institutional leaders, or student testimonials.
3. **Calm, Neutral Visual Metaphors:** Prefer clean vector/isometric coordination illustrations, geometric ribbons, and structured UI previews over imagery of syringes, specimen cups, handcuffs, police silhouettes, or distress/illness tropes.
4. **No Random Hotlinked Assets:** All media must be cleared, licensed, registered in [`ASSET_REGISTER.md`](ASSET_REGISTER.md), and served locally/from controlled storage.
5. **Respectful Nigerian Representation:** When commissioned photography is approved in the future, depict realistic Nigerian tertiary campus and professional lab contexts with written consent and photo releases (model release logged in `ASSET_REGISTER.md`).

---

## 7. Data Visualisation & Clinical Copy Rules

- **Real API Data Only in Production:** Charts display real backend data with explicit **denominator (`n = …`)**, **time window**, and **`last_updated_at`** freshness timestamp.
- **Synthetic Data Labelling:** Any wireframe, staging build, pitch preview, or demo environment displaying fabricated records **must** render a persistent, high-contrast **`SYNTHETIC DEMO DATA`** badge in the global header or card frame.
- **Non-Punitive Clinical Status Styling:** A **presumptive positive** screening result uses calm **Muted Lavender / Plum** informational emphasis (`#6B3FA0` text on `#F5F0FA` surface with `#7A6FB8` border and explicit `"Confirmatory testing required"` label) — **never** alarm red, skull/warning sirens, or `"FAILED"` badges. Reserve red strictly for technical system errors, payment failures, or rejected/invalid specimens.
- **Small-Group Suppression Notice:** Aggregate University Dashboard charts suppress sub-cohorts below the policy threshold `k` (see [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md) / clinical privacy policy) with a visible, neutral explanation rather than silent blank bars.

---

## 8. Discrepancy & Remediation Tracker (`SRC-002`)

| Item | Status | Required Action | Decision / Ref |
|---|---|---|---|
| No SVG/EPS/PDF vector masters | `OPEN GAP` | Commission vector master production from qualified designer | `DEC-009` |
| 5 of 8 `.png` files contain JPEG payloads | `OPEN GAP` | Re-export true transparent PNGs + WebP + SVGs after vector cleanup | `DEC-009` |
| 3 divergent cross geometries (logo vs favicon vs signage) | `OPEN GAP` | Lock single master geometry + single simplified favicon optical cut | `DEC-009` |
| Two-tone vs solid wordmark usage | `ADDRESSED IN DOCS` | Solid Deep Indigo for UI/small scale; two-tone pending vector/contrast approval | [`LOGO_USAGE.md`](LOGO_USAGE.md) |
| `#54C1C9` fails WCAG 2.2 AA on light backgrounds | `PROPOSED FIX` | Adopt `#1D6F77` accessible teal text token | `DEC-008` |
| No approved font files specified in `SRC-002` | `PROPOSED FIX` | Approve `Plus Jakarta Sans` (or `Inter`) + `JetBrains Mono` | `DEC-011` |
| Tagline vs multi-programme expansion | `OPEN DECISION` | Confirm Phase 1 tagline scope | `DEC-010` |
| Legacy `Ally Care` text baked into `SRC-002` assets / BAS Group `ALLYCare` conflict | `TRANSITIONED` | Adopted `AP Care`; commission SVG wordmark update (`DEC-009`) & finish CAC/TM search (`DEC-001`) | `DEC-001`, `DEC-009` |
