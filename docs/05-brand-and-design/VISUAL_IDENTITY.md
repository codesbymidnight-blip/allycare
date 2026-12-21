# Ally Care — Visual Identity Specification

| Field | Value |
|---|---|
| **Document ID** | `BRD-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Visual Design Lead |
| **Source References** | `SRC-001` (Section 15), `SRC-002` (All 5 active rebrand assets + `BRAND_GUIDELINES.md`) |
| **Dependencies** | [`BRAND_GUIDELINES.md`](BRAND_GUIDELINES.md), [`ASSET_REGISTER.md`](ASSET_REGISTER.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

---

## 1. Visual Concept: Interwoven Coordination

Visual inspection of `SRC-002` establishes a cohesive design language built on **three visual pillars**:

1. **Folded-Ribbon Continuity** — Overlapping ribbons in Deep Indigo (`#3B3E95`), Turquoise Teal (`#54C1C9`), and Muted Lavender (`#7A6FB8`) symbolise three distinct, connected participants: the **institution**, the **student**, and the **independent partner laboratory**.
2. **Negative-Space Healthcare Cross** — The cross emerges *between* the ribbons rather than dominating them, signalling coordination and protective care rather than diagnostic or hospital ownership.
3. **Structured Precision Grid** — As demonstrated in [`ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png), hairline engineering grids and subtle cross-in-diamond nodes ground the brand in institutional order, auditability, and digital reliability.

---

## 2. Supplied Brand Palette (`SRC-002` — Untouched Values)

| Token Name | Hex | RGB | HSL (approx.) | Surface Role |
|---|---|---|---|---|
| `brand-indigo` | `#3B3E95` | `59, 62, 149` | `238°, 43%, 41%` | Primary brand identity, main CTAs, active indicators, key headers |
| `brand-teal` | `#54C1C9` | `84, 193, 201` | `184°, 51%, 56%` | Secondary accent, dark-surface highlights, ribbons, decorative lines |
| `brand-lavender` | `#7A6FB8` | `122, 111, 184` | `249°, 34%, 58%` | Supporting ribbon hue, charts, soft privacy motifs, presumptive accents |
| `brand-dark-indigo` | `#272968` | `39, 41, 104` | `238°, 45%, 28%` | Deep navigation surfaces, dark hero cards, signage totems, high-trust anchors |
| `brand-charcoal` | `#333333` | `51, 51, 51` | `0°, 0%, 20%` | Primary body text, headings, numeric data on light surfaces |
| `brand-canvas` | `#F4F7FB` | `244, 247, 251` | `214°, 41%, 97%` | Light application canvas, muted backdrops, hero grid base |

### 60 / 30 / 10 Visual Balance Rule (`PROPOSED`)
- **60% — Calm Light Surfaces:** `#F4F7FB` canvas + `#FFFFFF` elevated cards and crisp `#D8E0EB` structural borders. Keeps clinical and financial screens airy and readable.
- **30% — Deep Indigo & Charcoal Structure:** `#333333` typography, `#3B3E95` primary actions/active states, and `#272968` sidebars/headers (where dark shells apply, e.g., Ops Console, University nav, QA rail).
- **10% — Turquoise Teal & Muted Lavender Accents:** Accent bars, ribbon motifs, data series, dark-surface highlights, and non-punitive status badges (using accessible darkened variants on light backgrounds).

---

## 3. Verified WCAG 2.2 AA Contrast Audit & Accessible Extensions

All ratios below are computed directly via the W3C WCAG 2.2 relative luminance formula (`(L1 + 0.05) / (L2 + 0.05)`).

### 3.1 Supplied Brand Colours Audit

| Foreground | Background | Ratio | Normal Text (`4.5:1`) | Large Text / UI (`3.0:1`) | Verdict & Rule |
|---|---|---:|:---:|:---:|---|
| `#3B3E95` (Deep Indigo) | `#FFFFFF` | **9.09:1** | PASS (AAA) | PASS | Approved for all text, links, buttons, icons |
| `#3B3E95` (Deep Indigo) | `#F4F7FB` | **8.46:1** | PASS (AAA) | PASS | Approved for all text, links, icons on canvas |
| `#272968` (Dark Indigo) | `#FFFFFF` | **13.10:1** | PASS (AAA) | PASS | Approved for headings, dark cards, high-emphasis text |
| `#272968` (Dark Indigo) | `#F4F7FB` | **12.19:1** | PASS (AAA) | PASS | Approved for headings and high-emphasis text |
| `#333333` (Charcoal) | `#FFFFFF` | **12.63:1** | PASS (AAA) | PASS | Default body text on cards |
| `#333333` (Charcoal) | `#F4F7FB` | **11.76:1** | PASS (AAA) | PASS | Default body text on app canvas |
| `#54C1C9` (Turquoise Teal) | `#FFFFFF` | **2.13:1** | **FAIL** | **FAIL** | **PROHIBITED** for text, links, borders, or UI icons on white |
| `#54C1C9` (Turquoise Teal) | `#F4F7FB` | **1.98:1** | **FAIL** | **FAIL** | **PROHIBITED** for text, links, borders, or UI icons on canvas |
| `#54C1C9` (Turquoise Teal) | `#272968` | **6.14:1** | PASS (AA) | PASS | **APPROVED** for text, active icons & focus rings on Dark Indigo |
| `#54C1C9` (Turquoise Teal) | `#3B3E95` | **4.27:1** | **FAIL** | PASS | Large display text (`≥24px` / `≥18.66px bold`) or decorative icons only |
| `#7A6FB8` (Muted Lavender) | `#FFFFFF` | **4.38:1** | **FAIL** | PASS | Large text, non-text borders, chart series & decorative shapes only |
| `#7A6FB8` (Muted Lavender) | `#F4F7FB` | **4.08:1** | **FAIL** | PASS | Large text, borders, chart series & decorative shapes only |
| `#7A6FB8` (Muted Lavender) | `#272968` | **2.99:1** | **FAIL** | **BORDERLINE FAIL** | Avoid for text/icons on Dark Indigo; decorative faint motif only |

> [!NOTE]
> The exact computed contrast ratio of `#54C1C9` on `#272968` is **6.14:1** (comfortably passing WCAG 2.2 AA normal text `4.5:1` and non-text UI `3.0:1`). Dark Indigo `#272968` text on a solid `#54C1C9` badge also achieves **6.14:1** (and Charcoal `#333333` on `#54C1C9` achieves **5.93:1**).

### 3.2 `PROPOSED` Accessible UI Extension Tokens (`DEC-008`)

These extensions derive faithfully from the supplied hues without altering the official brand palette:

| Proposed Token | Hex | Tested Background | Ratio | Usage |
|---|---|---|---:|---|
| `teal-text-accessible` | `#1D6F77` | `#FFFFFF` / `#F4F7FB` | **5.85:1 / 5.44:1** | Links, inline teal labels, secondary button text, accessible icons |
| `teal-hover-accessible` | `#16585F` | `#FFFFFF` | **8.09:1** | Hover/pressed state for teal text links & secondary controls |
| `teal-border-accessible` | `#2B8790` | `#FFFFFF` / `#F4F7FB` | **4.22:1 / 3.93:1** | Active teal borders, focus indicators, chart strokes |
| `lavender-text-accessible` | `#5E5399` | `#FFFFFF` / `#F4F7FB` | **6.62:1 / 6.16:1** | Accessible lavender text, confirmatory pathway labels |
| `text-secondary` | `#4F5B6B` | `#FFFFFF` / `#F4F7FB` | **6.91:1 / 6.43:1** | Metadata, helper text, timestamps, denominators |
| `border-strong` | `#6E7C91` | `#FFFFFF` / `#F4F7FB` | **4.24:1 / 3.94:1** | Form input borders, checkboxes, outline buttons (`≥3:1`) |

Complete semantic status tokens (including non-punitive presumptive positive tokens) reside in [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md).

---

## 4. Motif & Pattern System (`SRC-002`)

Inspected from [`ally_care_motif_pattern_sheet_rebrand.png`](../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png) (4 quadrants):

| Panel | Description | Design Meaning | Permitted UI/Brand Context | Max Contrast / Opacity |
|---|---|---|---|---|
| **Panel 1** (Top-Left) | Repeating folded-ribbon cross tessellation in Indigo, Lavender & Teal on white | Network of care & coordinated checkpoints | Onboarding cards, email headers, PDF report covers | `4%–8%` opacity behind text; up to `100%` as pure graphic strip |
| **Panel 2** (Top-Right) | Flowing multi-line wave contours transitioning Teal → Indigo | Continuity, calm progress, longitudinal wellness | Public hero dividers, section transitions, presentation slides | Subtle edge placement; never behind data tables |
| **Panel 3** (Bottom-Left) | Overlapping translucent hexagonal/shield loops in Teal, Indigo & Lavender | Data privacy, tenant boundaries, safeguarded trust | Consent/NDPA privacy explainer panels, security overview headers | `6%–10%` opacity; **never** styled as a government seal |
| **Panel 4** (Bottom-Right) | Thin-line geometric cross tessellation in Teal & Lavender over `#272968` Dark Indigo | Precision, oversight, high-trust dark surface | Login split-panel, dark navigation headers, signage totems | Keep line strokes at `10%–22%` opacity behind white UI text |

---

## 5. Observed Reference Assets (`SRC-002`)

### 5.1 Hero Banner ([`ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png))
- `#F4F7FB` Soft Off-White background overlaid with a faint technical grid (square cells with subtle node ticks).
- Left column: **solid Deep Indigo (`#3B3E95`) `Ally Care` wordmark**, short horizontal `#54C1C9` Teal accent bar, Charcoal tagline `Coordinated Campus Healthcare`.
- Right column: diagonal layered folded ribbons in Indigo, Teal & Lavender connected by fine circuit-like lines and rounded cross-in-diamond nodes.
- **Note:** Currently JPEG-encoded with a `.png` extension (`1344×756 px`). Treat as **reference artwork** until recreated as responsive SVG + clean web banner.

### 5.2 Indoor Signage Mockup ([`ally_care_indoor_signage_mockup.png`](../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png))
- Acrylic/brushed-metal wall sign mounted on timber slat backing showing solid Deep Indigo `Ally Care` beside a 4-loop interwoven cross mark.
- Free-standing `#3B3E95` / Deep Indigo directional totem reading **`Check-In & Coordination`** with white arrow and reversed white wordmark.
- **Governance note:** Illustrative physical moodboard only. Do **not** fabricate signage for real campuses prior to `DEC-001` naming clearance and master SVG lock (`DEC-009`), and remember Ally Care does not operate specimen-collection rooms directly.

---

## 6. Motif-to-Workspace Mapping

```mermaid
flowchart LR
    Hero["Public & Auth Pages (Grid + Ribbon Flow)"]
    Stu["Student Portal (Soft Off-White, Gentle Rounded Cards)"]
    Lab["Laboratory Portal (Flat White, High-Density Tabular Grid)"]
    Uni["University Dashboard (Clean Executive Cards, Shield Privacy Cue)"]
    Ops["Operations Console (Dark Indigo Rail + Crisp Light Tower)"]
    QA["Quality & Audit Workspace (Neutral Ledger, Minimal Ornament)"]

    M1["Motif Panel 1: Cross Tile"] -. "Subtle Cover" .-> Hero
    M2["Motif Panel 2: Wave Flow"] -. "Accent Divider" .-> Stu
    M3["Motif Panel 3: Shield Loops"] -. "Privacy Notice" .-> Uni
    M4["Motif Panel 4: Dark Cross Line"] -. "Login / Rail Header" .-> Ops
    None["Zero Decorative Motifs (Max Focus)"] -.-> Lab
    None -.-> QA
```

---

## 7. Shape, Depth & Surface Language

- **Geometry:** Gently rounded squircles and pills echo the rounded bends of the folded-ribbon mark — buttons/inputs `8px`, cards `12px`, modals `16px`, status chips `9999px`. Lab/QA high-density tables tighten slightly to `6px–8px` radii for crisp scannability.
- **Elevation:** Prefer **hairline structural borders (`#D8E0EB`) + surface tint shifts (`#F4F7FB` → `#FFFFFF`)** over heavy drop shadows. Subtle indigo-tinted ambient shadows (`rgba(39, 41, 104, 0.08)`) denote elevated modals, popovers, and sticky drawers only.
- **Iconography (`PROPOSED`):** Single-weight rounded-corner stroke icon family (e.g., `Lucide`, `1.75px` stroke, `20px`/`16px` optical sizes) — clean, open-source, MIT-licensed, visually harmonious with the geometric ribbons. Confirm in `DEC-011`.
- **Dark Mode Posture (`PROPOSED`):** **Deferred for MVP.** Light mode (`#F4F7FB` / `#FFFFFF`) with Deep/Dark Indigo structural chrome guarantees consistent clinical readability and lowers QA surface area for the bootstrapped pilot launch.
