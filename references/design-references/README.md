# Ally Care — Design References Catalogue

| Field | Value |
|---|---|
| **Document ID** | `REF-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Design & Product Research |
| **Source References** | `SRC-001` (Section 15), `SRC-002` |
| **Dependencies** | [`../../docs/05-brand-and-design/ASSET_REGISTER.md`](../../docs/05-brand-and-design/ASSET_REGISTER.md), [`../../docs/05-brand-and-design/BRAND_GUIDELINES.md`](../../docs/05-brand-and-design/BRAND_GUIDELINES.md) |

---

## 1. Purpose

This directory tracks **verified visual, accessibility, healthcare-UX, and typographic design references** informing the Ally Care brand and design system. No third-party mockups, copyrighted screenshots, or unverified design inspiration galleries are stored here.

---

## 2. Supplied Primary Visual References (`SRC-002`)

All extracted originals remain preserved untouched in [`../../source-materials/brand-assets/`](../../source-materials/brand-assets/):

| Ref | File | Role | Status |
|---|---|---|---|
| `SRC-002-01` | [`BRAND_GUIDELINES.md`](../../source-materials/brand-assets/BRAND_GUIDELINES.md) | Supplied 6-colour palette & asset index | `ACTIVE` |
| `SRC-002-02` | [`ally_care_logo_rebrand.png`](../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png) | Primary 8-point folded-ribbon cross mark + two-tone stacked lockup | `REFERENCE — NEEDS SVG` |
| `SRC-002-03` | [`ally_care_app_icon_favicon.png`](../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png) | Optical-size 4-arm folded-ribbon cross squircle icon | `REFERENCE — NEEDS SVG` |
| `SRC-002-04` | [`ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png) | Hero banner direction (grid + diagonal ribbons + solid Deep Indigo wordmark) | `REFERENCE — JPEG PAYLOAD` |
| `SRC-002-05` | [`ally_care_motif_pattern_sheet_rebrand.png`](../../source-materials/brand-assets/motifs/ally_care_motif_pattern_sheet_rebrand.png) | 4-panel motif & pattern system | `REFERENCE — JPEG PAYLOAD` |
| `SRC-002-06` | [`ally_care_indoor_signage_mockup.png`](../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png) | Environmental moodboard & dark-surface totem reference | `MOODBOARD ONLY` |
| `SRC-002-07..09` | `initial_concepts/*` (3 files) | Earlier v1 logo, banner, and shared motif concepts | `SUPERSEDED — ARCHIVE ONLY` |

---

## 3. Public Design, Accessibility & Healthcare-UX Reference Standards

These widely recognised **public standards and open design principles** inform Ally Care's specification decisions (referenced conceptually as design benchmarks — **not** endorsements, certifications, or affiliated products):

| Reference | Scope Applied to Ally Care | Application Docs |
|---|---|---|
| **W3C WCAG 2.2 (Level AA)** | Contrast formulas (`4.5:1` / `3.0:1`), non-colour cues (1.4.1), focus-not-obscured (2.4.11), target size (2.5.8), accessible auth (3.3.8), reflow (1.4.10) | [`ACCESSIBILITY_GUIDELINES.md`](../../docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md), [`DESIGN_TOKENS.md`](../../docs/05-brand-and-design/DESIGN_TOKENS.md) |
| **W3C Design Tokens Format (Conceptual 3-Tier Pattern)** | Primitive → Semantic → Component token layering for maintainable multi-workspace theming | [`DESIGN_SYSTEM.md`](../../docs/05-brand-and-design/DESIGN_SYSTEM.md), [`DESIGN_TOKENS.md`](../../docs/05-brand-and-design/DESIGN_TOKENS.md) |
| **NHS Digital Service Manual (Health Content & Calm UI Philosophy)** | Plain-language clinical explanations, non-alarmist result phrasing, clear "What happens next" guidance, high-contrast healthcare forms | [`BRAND_STRATEGY.md`](../../docs/05-brand-and-design/BRAND_STRATEGY.md), [`COMPONENT_LIBRARY.md`](../../docs/05-brand-and-design/COMPONENT_LIBRARY.md) |
| **GOV.UK Design System (Accessible Forms & Step-by-Step Pattern)** | One-thing-per-step flows for stressed users, clear inline error summaries, accessible radio/checkbox cards, explicit legal notice presentation | [`COMPONENT_LIBRARY.md`](../../docs/05-brand-and-design/COMPONENT_LIBRARY.md), [`SCREEN_INVENTORY.md`](../../docs/05-brand-and-design/SCREEN_INVENTORY.md) |
| **SIL Open Font License 1.1 Candidates (`Plus Jakarta Sans` / `Inter` / `JetBrains Mono`)** | Variable, legible UI + tabular monospace font candidates (`PROPOSED` — `DEC-011`) | [`DESIGN_TOKENS.md`](../../docs/05-brand-and-design/DESIGN_TOKENS.md) |
| **Lucide Iconography (MIT License)** | Proposed clean 1.75px rounded-stroke UI icon library (`PROPOSED` — `DEC-011`) | [`VISUAL_IDENTITY.md`](../../docs/05-brand-and-design/VISUAL_IDENTITY.md) |

*(Note: Verify exact current licence files when bundling fonts/icons during authorised implementation; do not copy government logos or trademarked NHS/GOV.UK marks.)*

---

## 4. Planned Future Artefact Slots (Empty Until Approved Phase)

Once `DEC-001` (naming/trademark clearance) and pre-development gates close, organise future design deliverables cleanly here (or in linked design tooling) and register each entry in [`ASSET_REGISTER.md`](../../docs/05-brand-and-design/ASSET_REGISTER.md):

- `figma-links.md` — Links to approved read-only Figma component library & clickable prototypes.
- `vector-masters/` — Approved master SVGs (never overwrite `source-materials/brand-assets/`).
- `wireframes/` — Low- and mid-fidelity flows for the 50 MVP screens (`SCR-PUB..QA`).
- `usability-notes/` — Anonymised findings from pilot student, MLS lab staff, and university admin usability tests (synthetic data only).

---

## 5. Design Anti-Patterns (Explicitly Do Not Reference or Copy)

- **Law-Enforcement / Punitive Testing Dashboards:** Red sirens, mugshot-style cards, "Offenders / Violators" lists, or automatic-suspension scoreboards.
- **Consumer Wellness Hype Apps:** Neon gradients, gamified streak badges, confetti animations on screening results, or dark-pattern upsells.
- **Diagnostic EHR Clutter:** Dense hospital-ward vital-signs monitors implying Ally Care diagnoses or treats patients.
- **Crypto / Fintech "Hype" Dashboards:** Speculative gauges, ticker animations, or outcome-linked revenue incentives.
- **Unverified Trust Badges:** Copying "NDLEA Partner", "HIPAA Compliant", or fake ISO/SOC seals onto mockups.
