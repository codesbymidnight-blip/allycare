# AP Care — Logo Usage & Asset Discrepancy Specification

| Field | Value |
|---|---|
| **Document ID** | `BRD-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Brand & Design Lead |
| **Source References** | `SRC-002` (`logos/`, `icons/`, `banners/`, `signage/`, `initial_concepts/`) |
| **Dependencies** | [`BRAND_GUIDELINES.md`](BRAND_GUIDELINES.md), [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md), [`ASSET_REGISTER.md`](ASSET_REGISTER.md) |

---

## 1. Purpose

This specification defines exact usage rules for every **AP Care** brand mark, documents verified geometric and technical discrepancies across the supplied `SRC-002` package (which still bears legacy `Ally Care` wordmark artwork), and specifies the vector master remediation brief required before production launch (`DEC-009`).

---

## 2. Supplied Marks & Classification

| Mark | Source File | Description | Current Status |
|---|---|---|---|
| **Primary Stacked Logo** | [`ally_care_logo_rebrand.png`](../../source-materials/brand-assets/logos/ally_care_logo_rebrand.png) | 8-point folded-ribbon knot framing a negative-space cross; stacked two-tone wordmark (`Ally` `#3B3E95`, `Care` `#54C1C9`) + `Coordinated Campus Healthcare` in Charcoal `#333333`. `1024×1024 px` PNG (opaque white background). | **Reference Primary** (raster only; awaiting SVG master) |
| **App Icon / Favicon** | [`ally_care_app_icon_favicon.png`](../../source-materials/brand-assets/icons/ally_care_app_icon_favicon.png) | Simplified 4-arm folded-ribbon cross in Teal & Lavender framing a crisp white medical cross inside a Deep Indigo `#3B3E95` rounded squircle. `1024×1024 px` PNG (opaque white corners). | **Reference Small-Scale Mark** (awaiting transparent PNG & SVG/ICO pack) |
| **Hero Banner Wordmark** | [`ally_care_hero_banner_rebrand.png`](../../source-materials/brand-assets/banners/ally_care_hero_banner_rebrand.png) | Solid Deep Indigo `#3B3E95` horizontal `Ally Care` + teal underline bar + Charcoal tagline. | **Reference Wordmark** (banner is JPEG payload with `.png` ext.) |
| **Signage Mark** | [`ally_care_indoor_signage_mockup.png`](../../source-materials/brand-assets/signage/ally_care_indoor_signage_mockup.png) | 4-loop interwoven cross + solid Deep Indigo wordmark (and white reversed lockup on dark totem). | **Moodboard Only** (divergent mark geometry) |
| **Initial Concepts (`v1`)** | `source-materials/brand-assets/initial_concepts/*` (3 files) | Earlier diamond-cross logo, braided ribbon banner, and shared motif sheet. | **`SUPERSEDED — ARCHIVE ONLY`** |

---

## 3. Verified Asset Discrepancies (`SRC-002`)

| ID | Discrepancy | Evidence Observed | Required Resolution (`DEC-009`) |
|---|---|---|---|
| `SRC-GAP-002` | **No vector masters supplied** | Zero `.svg`, `.eps`, `.ai`, or vector `.pdf` files exist in `SRC-002`. Only raster PNG/JPEG files exist. | Commission clean vector redraw (monoline + flat + layered colour) in Figma/Illustrator, exported to optimised SVG. |
| `SRC-GAP-002b` | **Mislabelled file encoding** | 5 of 8 `.png` files (`hero_banner`, `motif_pattern_sheet`, `indoor_signage_mockup`, `banner_v1`, `motif_v1`) contain **JPEG payloads** with `.png` extensions (lossy compression, no alpha channel). | Do not ship raw `.png`-named JPEGs to production; preserve originals untouched and export clean WebP/AVIF/SVG/transparent PNG derivatives in a separate build folder after approval. |
| `SRC-DISC-001` | **Three subtly divergent cross geometries** | (1) 8-point folded-ribbon knot in primary logo, (2) 4-arm folded-ribbon cross in app icon, (3) 4-loop interwoven cross in signage mockup. | Formally lock **one** master primary mark (recommended: 8-point knot) and **one** optical-size simplified mark (recommended: 4-arm cross from app icon) for sizes `≤40px`. Retire the 4-loop signage variant. |
| `SRC-DISC-002` | **Two-tone vs solid wordmark divergence** | Primary stacked logo uses two-tone (`Ally` `#3B3E95`, `Care` `#54C1C9`); banner & signage use solid `#3B3E95` (or white on dark). | Apply the explicit surface/contrast rule in Section 4 below for the updated **`AP Care`** wordmark: solid Deep Indigo or white reversal for UI/small scale; two-tone (`AP` `#3B3E95`, `Care` `#54C1C9`) restricted to large display (`≥200px` wide) or updated accessible teal pending `DEC-008`/`DEC-009`. |
| `SRC-DISC-005` | **Legacy `Ally Care` text inside `SRC-002` rasters** | All supplied `SRC-002` logo/banner/signage rasters render the superseded `Ally Care` wordmark. | Preserve `SRC-002` untouched in `source-materials/`; replace wordmark text with **`AP Care`** during `DEC-009` SVG vector master creation (after `DEC-001` CAC/TM clearance). Never abbreviate to standalone `APC`. |
| `SRC-DISC-003` | **Opaque white raster backgrounds** | Both `ally_care_logo_rebrand.png` and `ally_care_app_icon_favicon.png` sit on solid white squares rather than transparent alpha channels. | Never overlay current PNGs on `#F4F7FB` canvas or `#272968` dark nav bars — white bounding boxes will appear visibly broken. Require transparent SVG/PNG exports before UI integration. |
| `SRC-DISC-004` | **Tagline locked inside logo bitmap** | `Coordinated Campus Healthcare` is baked into the primary PNG and becomes illegible below ~180px width. | Maintain separate lockup exports: **(a)** with tagline (marketing/print ≥200px), **(b)** without tagline (navbars/emails/headers), **(c)** symbol-only (avatars/favicons). |

---

## 4. Approved Lockup Selection Rules (`PROPOSED`)

| Context / Surface | Recommended Lockup | Colour Treatment | Tagline Included? |
|---|---|---|---|
| **Marketing Hero / Deck Cover (Light, ≥200px wide)** | Primary Stacked or Horizontal Lockup | Solid Deep Indigo `#3B3E95` wordmark (preferred for contrast) OR two-tone only on pure `#FFFFFF` at display scale (`≥240px`) | Optional (`Coordinated Campus Healthcare`) |
| **App Header / Sidebar (Light `#FFFFFF` / `#F4F7FB`)** | Horizontal Symbol + Wordmark | Full-colour symbol + **Solid `#3B3E95` wordmark** | **No** |
| **App Sidebar / Login Panel (Dark `#272968`)** | Horizontal Reversed Lockup | Full-colour icon/ribbon mark (lightened for clarity) OR crisp `#FFFFFF` mono mark + **`#FFFFFF` wordmark** | **No** |
| **Favicon / PWA / Mobile App Icon (16–64px)** | Simplified 4-arm Cross Squircle | White cross + Teal/Lavender arms on `#3B3E95` squircle | **No** |
| **Transactional Email Header (Light)** | Horizontal Lockup (PNG/SVG fallback) | Solid `#3B3E95` wordmark, explicit `alt="AP Care"` | **No** |
| **PDF Receipts / Audit Reports (Print & Greyscale)** | Horizontal Monochrome Lockup | 100% `#272968` or `#000000` (must remain legible in B&W laser print) | Optional (small footer or header subtitle) |
| **Tenant Co-Branded Portal** | AP Care mark (subtle `"Powered by AP Care"` or secondary position) + Verified Tenant Name | Never fuse the AP Care mark into a university crest | **No** |

> [!WARNING]
> **Contrast Note on Two-Tone Wordmark:** In the legacy `ally_care_logo_rebrand.png`, `Care` is set in `#54C1C9` on white (**2.13:1 contrast**). Under WCAG 2.2 AA, **brand logotypes are technically exempt** from contrast requirements (SC 1.4.3 exception), **however** poor legibility undermines trust for healthcare users on bright Nigerian outdoor screens and low-DPI devices. AP Care therefore recommends **solid Deep Indigo `#3B3E95` (`9.09:1`)** for all functional UI wordmarks (`AP Care`) and reserving the two-tone treatment strictly for approved large display brand lockups — pending final confirmation under `DEC-009`.

---

## 5. Clearspace & Minimum Sizes

Define clearspace unit **`X`** as the **width of one ribbon band** inside the primary mark (approx. `1/8` of the symbol width; or `0.25 × icon height` for the app icon squircle).

- **Minimum Clearspace:** Maintain at least **`2X`** of unobstructed background around the symbol-only mark, and at least **`1× cap-height of "A"`** around the full horizontal or stacked lockup on all four sides.
- **No Crowding:** Never place university crests, partner badges, close buttons, or border lines inside the clearspace zone.

| Lockup Variant | Digital Minimum | Print Minimum |
|---|---|---|
| Stacked Logo **with** Tagline | `180px` wide | `45mm` wide |
| Horizontal Lockup **without** Tagline | `120px` wide (height `~28–32px`) | `30mm` wide |
| Primary 8-Point Symbol Only | `32×32 px` | `10mm × 10mm` |
| Simplified 4-Arm App Icon / Favicon | `16×16 px` *(16px requires crisp pixel-snapped SVG/ICO)* | `8mm × 8mm` |

---

## 6. Prohibited Modifications (Do Not Do)

- Do **not** stretch, skew, rotate, crop, or distort the proportions of either mark.
- Do **not** recolour the ribbons outside the supplied palette or approved monochrome/reversed masters.
- Do **not** add drop shadows, outer glows, bevels, gradients, or heavy outlines onto the logo in digital UI.
- Do **not** extract individual ribbon segments to make makeshift sub-brand icons without design approval.
- Do **not** place the full-colour dark-wordmark logo over busy photography, dark patterns, or low-contrast `#54C1C9` fills.
- Do **not** overlay the current opaque white `.png` assets onto tinted (`#F4F7FB`) or dark (`#272968`) containers.
- Do **not** resurrect any asset from `source-materials/brand-assets/initial_concepts/`.
- Do **not** lock final print/physical signage assets before `DEC-001` naming/trademark clearance completes.

---

## 7. Vector Master Deliverables Brief (Pre-Launch Action `DEC-009`)

When a qualified brand designer executes remediation **after** `DEC-001` naming clearance, commission this exact asset package:

1. **Master SVG Files (Optimised, `viewBox` snapped, outlined text + live-font source — rendered with **`AP Care`** wordmark):**
   - `ap-care-lockup-horizontal-indigo.svg` (transparent)
   - `ap-care-lockup-horizontal-reversed.svg` (white on transparent)
   - `ap-care-lockup-horizontal-mono.svg` (single-colour `#272968` / `#000000`)
   - `ap-care-lockup-stacked-tagline.svg` (with verified tagline)
   - `ap-care-lockup-stacked-twotone.svg` (large-scale display only: `AP` `#3B3E95`, `Care` `#54C1C9`)
   - `ap-care-symbol-8pt.svg` (primary knot, flat & layered versions)
   - `ap-care-icon-4arm-squircle.svg` (optical-size simplified mark)
   - `ap-care-icon-4arm-maskable.svg` (Android/PWA safe-zone 80% inner circle)
2. **Raster & Platform Exports (True Encodings):**
   - `favicon.ico` (16/32/48px), `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (180×180), Open Graph social card (`1200×630` PNG/WebP).
3. **Seamless SVG Pattern Tiles:**
   - Panel 1 (light cross tessellation), Panel 2 (wave contours), Panel 3 (hex/shield loops), Panel 4 (dark `#272968` cross line tile).
4. **Source Design File:**
   - Editable `.fig` or `.ai` master with grid construction, clearspace overlays, and colour swatch variables matching [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md).
