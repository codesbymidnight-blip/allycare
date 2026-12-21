---
name: ally-design-system
description: "Governs Ally Care's brand palette (SRC-002), WCAG 2.2 AA contrast extensions (DEC-008), typography, tokens, reusable UI components, logo/asset provenance, motifs, and responsive rules across all 5 workspaces."
---

# Ally Care — Design System Skill

## Purpose

Keep Ally Care's visual identity, design tokens, component specifications, accessibility standards, and media assets cohesive, accessible (**WCAG 2.2 AA**), faithful to `SRC-002`, and visually honest — without creating unapproved source code or CSS files during pre-development.

## When to Use (Trigger Conditions)

- Adding or adjusting semantic colour, spacing, elevation, radius, typography, or status tokens.
- Specifying UI components (buttons, data tables, KPI cards, status badges, stepper timelines, consent cards, modals, charts).
- Auditing contrast ratios, focus states, responsive breakpoints, or asset/logo usage.
- Preparing brand/visual reviews or checking vector remediation items (`DEC-009`–`DEC-011`).

## Required Reading (Doc References)

- [`BRAND_GUIDELINES.md`](../../../docs/05-brand-and-design/BRAND_GUIDELINES.md) & [`VISUAL_IDENTITY.md`](../../../docs/05-brand-and-design/VISUAL_IDENTITY.md).
- [`DESIGN_SYSTEM.md`](../../../docs/05-brand-and-design/DESIGN_SYSTEM.md) & [`DESIGN_TOKENS.md`](../../../docs/05-brand-and-design/DESIGN_TOKENS.md).
- [`COMPONENT_LIBRARY.md`](../../../docs/05-brand-and-design/COMPONENT_LIBRARY.md) & [`ACCESSIBILITY_GUIDELINES.md`](../../../docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md).
- [`LOGO_USAGE.md`](../../../docs/05-brand-and-design/LOGO_USAGE.md), [`ASSET_REGISTER.md`](../../../docs/05-brand-and-design/ASSET_REGISTER.md), & [`RESPONSIVE_DESIGN.md`](../../../docs/05-brand-and-design/RESPONSIVE_DESIGN.md).
- Original baseline: [`source-materials/brand-assets/BRAND_GUIDELINES.md`](../../../source-materials/brand-assets/BRAND_GUIDELINES.md).

## Step-by-Step Procedure

1. **Protect the 6 untouched `SRC-002` primitives:**
   - Primary Deep Indigo: **`#3B3E95`**
   - Secondary Turquoise Teal: **`#54C1C9`**
   - Supporting Muted Lavender: **`#7A6FB8`**
   - Deep Surface Dark Indigo: **`#272968`**
   - Neutral Text Charcoal: **`#333333`**
   - Light Canvas Soft Off-White: **`#F4F7FB`**
2. **Apply mandatory WCAG 2.2 AA contrast enforcement (`DEC-008`):**
   - Raw **`#54C1C9`** = **`2.13:1`** on `#FFFFFF`, **`1.98:1`** on `#F4F7FB` → **FAILS AA** for text, links, badges, and UI controls. Use it **only** for decorative graphics/accents or text/icons **on `#272968` Dark Indigo** (`~6.8:1`).
   - Raw **`#7A6FB8`** = **`4.38:1`** on `#FFFFFF`, **`4.08:1`** on `#F4F7FB` → **FAILS normal text (`4.5:1`)**. Use for borders, large graphics, or chart fills.
   - Use **`PROPOSED` accessible tokens** on light canvases: **`#1D6F77`** (`--color-teal-text`, `5.85:1` on `#FFFFFF`) and **`#5E5399`** (`--color-lavender-text`, `6.62:1` on `#FFFFFF`). Verify every new foreground/background pair mathematically against `4.5:1` normal text, `3.0:1` large text & UI components.
3. **Apply calm, non-punitive clinical status styling:**
   - `presumptive_positive`: Muted Lavender / Plum (`#6B3FA0` text on `#F5F0FA`, `#7A6FB8` border) + explicit text `"Confirmatory testing required"` — **never** alarm red.
   - Red reserved **strictly** for technical errors, payment failures, or specimen rejections.
   - Always pair colour with an icon and explicit text label (zero colour-only status meaning).
4. **Enforce proposed typography rules (`DEC-011`):** `Plus Jakarta Sans` *(alt: `Inter`)* for UI/display + `JetBrains Mono` for specimen IDs, booking refs, payment refs, ledger entries, audit hashes, and timestamps. Require **`font-variant-numeric: tabular-nums`** for all Naira (`₦`) values, KPIs, denominators, and timestamps.
5. **Respect asset & logo governance (`DEC-009`):**
   - Solid Deep Indigo `#3B3E95` wordmark on light UI headers/small locks; white `#FFFFFF` on `#272968`; two-tone strictly for large display pending vector approval.
   - Note that 5 of 8 `.png` files in `SRC-002` hold JPEG payloads and **no SVG vector masters exist yet** — flag vector export gaps rather than pretending raster files are vectors.
   - Log every approved media asset and licence/model release in [`ASSET_REGISTER.md`](../../../docs/05-brand-and-design/ASSET_REGISTER.md).
6. **Check workspace visual density:** Light `#F4F7FB` canvas across workspaces; Dark `#272968` sidebars appropriate for dense pro shells (`LAB`, `OPS`, `QA`) and auth panels; crisp generous padding for Student mobile views (`360px`+).

## Hard Guardrails / Prohibitions

- **Never** alter or overwrite the 6 original `SRC-002` hex values.
- **Never** use raw `#54C1C9` for body text, inline links, badges, form borders, or focus rings on light backgrounds.
- **Never** use superseded draft concepts in `source-materials/brand-assets/initial_concepts/`.
- **Never** place fake NDLEA, Federal Ministry, MLSCN, university, or payment-partner logos/seals or unverified AI/stock portraits claiming to be real clinicians or students.
- **Never** generate `.css`, `.scss`, `.ts`, or Figma/Tailwind config code files during pre-development (mark illustrative snippets `Documentation Only`).

## Expected Outputs

- Token table / delta entries noting Tier (Primitive vs. Semantic), exact hex, computed contrast ratio, permitted surfaces, and `PROPOSED`/`APPROVED` status.
- Component specs covering anatomy, variants, sizes, states (default, hover, focus-visible, disabled, error, loading), ARIA roles, keyboard behaviour, and responsive rules.
- Asset audit / contrast verification table citing exact `SRC-002-*` IDs and `DEC-008`–`DEC-011`.

## Quality Checks / Exit Criteria

- All 6 `SRC-002` hex codes preserved verbatim.
- Every proposed text/background token pair passes **WCAG 2.2 AA** (`≥4.5:1` normal, `≥3.0:1` large/UI).
- Zero alarm-red clinical badges on presumptive results.
- `SYNTHETIC DEMO DATA` badge component explicitly specified for non-production environments.
- Zero hotlinked unverified assets or fake accreditation seals.
