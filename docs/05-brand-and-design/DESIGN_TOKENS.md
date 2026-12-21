# Ally Care — Design Tokens Specification

| Field | Value |
|---|---|
| **Document ID** | `DSN-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Design System & Frontend Architecture |
| **Source References** | `SRC-001` (Section 15), `SRC-002` (`BRAND_GUIDELINES.md`) |
| **Dependencies** | [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md), [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

> [!NOTE]
> **Documentation Only:** Code blocks in this file illustrate conceptual CSS custom-property naming for future engineering implementation. **No `.css`, `.scss`, `.ts`, or token JSON files are created in this pre-development phase.** All `PROPOSED` extensions remain subject to founder approval (`DEC-008`, `DEC-011`).

---

## 1. Colour Tokens

### 1.1 Tier 1 — Supplied Brand Primitives (`SRC-002` — Untouched)

| Token | Value | Status | Source |
|---|---|---|---|
| `--color-brand-indigo` | `#3B3E95` | `VERIFIED BASELINE` | `SRC-002` Primary — Deep Indigo |
| `--color-brand-teal` | `#54C1C9` | `VERIFIED BASELINE` | `SRC-002` Secondary — Turquoise Teal *(decorative / dark-surface only)* |
| `--color-brand-lavender` | `#7A6FB8` | `VERIFIED BASELINE` | `SRC-002` Supporting — Muted Lavender *(large/border/chart only on light)* |
| `--color-brand-dark-indigo` | `#272968` | `VERIFIED BASELINE` | `SRC-002` Deep Surface — Dark Indigo |
| `--color-brand-charcoal` | `#333333` | `VERIFIED BASELINE` | `SRC-002` Neutral Text — Charcoal |
| `--color-brand-canvas` | `#F4F7FB` | `VERIFIED BASELINE` | `SRC-002` Light Canvas — Soft Off-White |

### 1.2 Tier 1 — Accessible Brand Scale Extensions (`PROPOSED` — `DEC-008`)

| Token | Value | Contrast Note (Computed) | Use |
|---|---|---|---|
| `--color-indigo-hover` | `#2F317B` | `>10:1` on `#FFFFFF` | Primary button hover/active |
| `--color-indigo-tint` | `#ECEEF8` | Base for `#3B3E95` text (`~7.9:1`) | Active nav highlight, selected row tint |
| `--color-teal-text` | `#1D6F77` | `5.85:1` on `#FFFFFF` / `5.44:1` on `#F4F7FB` | Accessible teal text, links, icons on light |
| `--color-teal-hover` | `#16585F` | `8.09:1` on `#FFFFFF` | Hover/active accessible teal text |
| `--color-teal-border` | `#2B8790` | `4.22:1` on `#FFFFFF` / `3.93:1` on `#F4F7FB` | Non-text active borders, chart strokes |
| `--color-teal-tint` | `#E8F7F8` | Soft teal fill | Subtle informational highlight background |
| `--color-lavender-text` | `#5E5399` | `6.62:1` on `#FFFFFF` / `6.16:1` on `#F4F7FB` | Accessible lavender text & links |
| `--color-lavender-tint` | `#F5F0FA` | Base for `#6B3FA0` text (`6.59:1`) | Non-punitive presumptive positive callout surface |

### 1.3 Tier 2 — Surface, Text, Border & Focus Semantic Tokens (`PROPOSED`)

| Category | Token | Value | Usage |
|---|---|---|---|
| **Surface** | `--surface-canvas` | `#F4F7FB` | App page canvas (all light workspaces) |
| **Surface** | `--surface-default` | `#FFFFFF` | Cards, panels, tables, form inputs, modals |
| **Surface** | `--surface-muted` | `#EBF0F7` | Table header rows, inactive tabs, secondary strips |
| **Surface** | `--surface-elevated` | `#FFFFFF` | Popovers, dropdowns, slide-over drawers (paired with shadow) |
| **Surface** | `--surface-deep` | `#272968` | Dark sidebars (Lab/Ops), auth split panel, footer |
| **Surface** | `--surface-deep-hover` | `#32357F` | Hover item inside `#272968` sidebar |
| **Text** | `--text-primary` | `#333333` | Body text, data values, primary labels (`12.63:1` on `#FFFFFF`) |
| **Text** | `--text-heading` | `#272968` | Page titles, card titles, KPI numbers (`13.10:1` on `#FFFFFF`) |
| **Text** | `--text-secondary` | `#4F5B6B` | Subtitles, metadata, denominators, timestamps (`6.91:1` on `#FFFFFF`) |
| **Text** | `--text-muted` | `#555E6E` | Placeholders (careful — use dark secondary for essential labels), footnotes (`6.54:1` on `#FFFFFF`) |
| **Text** | `--text-link` | `#3B3E95` | Standard inline links (`9.09:1` on `#FFFFFF`) |
| **Text** | `--text-link-alt` | `#1D6F77` | Secondary/accent inline links (`5.85:1` on `#FFFFFF`) |
| **Text** | `--text-on-dark` | `#FFFFFF` | Primary text on `#272968` / `#3B3E95` |
| **Text** | `--text-on-dark-accent` | `#54C1C9` | Active icons, accent labels & links on `#272968` (`6.14:1`) |
| **Border** | `--border-subtle` | `#D8E0EB` | Hairline card edges, table row dividers, separators |
| **Border** | `--border-strong` | `#6E7C91` | Input borders, checkboxes, outline buttons (`4.24:1` on `#FFFFFF` / `3.94:1` on `#F4F7FB`) |
| **Border** | `--border-active` | `#3B3E95` | Selected card, active tab underline |
| **Focus** | `--focus-ring-light` | `#3B3E95` | `2px solid` outline + `2px offset` on light surfaces (`9.09:1`) |
| **Focus** | `--focus-ring-dark` | `#54C1C9` | `2px solid` outline + `2px offset` on `#272968` dark surfaces (`6.14:1`) |
| **Backdrop** | `--overlay-backdrop` | `rgba(39, 41, 104, 0.48)` | Modal & drawer dimming scrim |

### 1.4 Tier 2 — Semantic Status & Clinical State Tokens (`PROPOSED`)

> [!IMPORTANT]
> **Clinical Dignity Rule:** Preliminary **presumptive positive** screening states **MUST NOT** use punitive red/danger styling. They use calm **Muted Lavender / Plum** with explicit non-diagnostic wording (`"Presumptive positive — confirmatory testing required"`). Red is reserved strictly for technical errors, payment failures, security blocks, or invalid/rejected specimens.

| Semantic State | Domain Example | Text Hex | Surface Hex | Border / Dot Hex | Text:Bg Ratio | Required Icon / Pattern |
|---|---|---|---|---|---:|---|
| **Neutral / Draft** | `ELIGIBLE`, `DRAFT`, `ARCHIVED` | `#3E4756` | `#EBF0F7` | `#6E7C91` | `8.19:1` | Circle dot / minus icon |
| **Pending / Action Needed** | `AWAITING_PAYMENT`, `PENDING_CONSENT`, `SCHEDULED` | `#8A5300` | `#FFF6E5` | `#C98A18` | `5.90:1` | Clock icon |
| **Informational / In Progress** | `CHECKED_IN`, `SPECIMEN_RECEIVED`, `IN_TESTING` | `#1F4B8E` | `#EEF4FC` | `#3B6CB7` | `7.73:1` | Loader / flask-outline / info icon |
| **Verified / Clear / Negative** | `PAYMENT_CONFIRMED`, `NEGATIVE`, `LAB_VERIFIED`, `RELEASED` | `#166534` | `#ECFDF3` | `#2E8555` | `6.76:1` | Check-circle icon |
| **Presumptive Positive** | `PRESUMPTIVE_POSITIVE` *(non-diagnostic!)* | `#6B3FA0` | `#F5F0FA` | `#7A6FB8` | `6.59:1` | Info-shield / arrow-right-circle + `"Confirmatory Required"` text |
| **Confirmatory In Progress** | `CONFIRMATORY_PENDING`, `CONFIRMATORY_ORDERED`, `IN_APPEAL` | `#4E317D` | `#EFE9F8` | `#5E5399` | `8.59:1` | Layers / git-branch icon |
| **Caution / SLA At Risk** | `SLA_WARNING`, `RECONCILIATION_VARIANCE`, `CORRECTED_RESULT` | `#7A4A00` | `#FFF4D6` | `#B4690E` | `6.83:1` | Alert-triangle icon |
| **Error / Failed / Rejected** | `PAYMENT_FAILED`, `SPECIMEN_REJECTED`, `ACCESS_DENIED`, `SYSTEM_ERROR` | `#991B1B` | `#FEF2F2` | `#C53030` | `7.60:1` | X-circle / octagon icon |
| **Synthetic Demo Marker** | `SYNTHETIC DEMO DATA` persistent environment badge | `#272968` | `#FDE68A` | `#B4690E` | `10.52:1` | Flask / eye icon + uppercase label |

*(Note: Confirmed positive results after independent GC-MS / LC-MS/MS validation remain clinical records governed by medical/counselling policy — use calm `--status-confirmatory-*` styling paired with direct support/counselling action, never punitive red sirens. Confirm final wording with clinical governance lead prior to launch.)*

---

## 2. Typography Tokens (`PROPOSED` — `DEC-011`)

| Token | Font Family | Fallback |
|---|---|---|
| `--font-sans` | `"Plus Jakarta Sans"` *(alt: `"Inter"`)* | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` |
| `--font-mono` | `"JetBrains Mono"` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` |

### Type Scale (Root `16px = 1rem`)

| Token | Size (`rem` / `px`) | Line Height | Weight | Letter Spacing | Typical Usage |
|---|---|---|---|---|---|
| `--text-display` | `2.00rem` / `32px` | `1.20` (`38.4px`) | `700` | `-0.02em` | Public hero headline, major marketing title |
| `--text-h1` | `1.50rem` / `24px` | `1.25` (`30px`) | `700` | `-0.015em` | Workspace page title (mobile `1.375rem` / `22px`) |
| `--text-h2` | `1.25rem` / `20px` | `1.30` (`26px`) | `600` | `-0.01em` | Section heading, modal title, drawer title |
| `--text-h3` | `1.0625rem` / `17px` | `1.35` (`23px`) | `600` | `0em` | Card header, sub-panel heading |
| `--text-body-lg` | `1.00rem` / `16px` | `1.55` (`24.8px`) | `400` | `0em` | Student portal body copy, consent text, callouts |
| `--text-body` | `0.875rem` / `14px` | `1.50` (`21px`) | `400` | `0em` | Default dashboard/workbench UI, form inputs, descriptions |
| `--text-body-sm` | `0.8125rem` / `13px` | `1.45` (`18.8px`) | `500` | `0em` | Compact table cells (Lab/Ops/QA), secondary buttons |
| `--text-label` | `0.75rem` / `12px` | `1.35` (`16.2px`) | `600` | `0.02em` | Status chips, table column headers, captions *(minimum UI size)* |
| `--text-kpi` | `1.75rem` / `28px` | `1.15` (`32px`) | `700` | `-0.02em` | Executive KPI numerals (`tabular-nums` mandatory) |
| `--text-mono` | `0.8125rem` / `13px` | `1.45` (`18.8px`) | `500` | `0em` | Specimen IDs, booking refs, ledger refs, hashes |

**Hard Rules:** Never render readable UI copy smaller than **`12px` (`0.75rem`)**. Apply `font-variant-numeric: tabular-nums` to all currency (`₦`), counts, ratios, dates, and times. Keep readable prose line length between **`60–72ch`** (especially consent notices and result explanations).

---

## 3. Spacing Scale (Strict 4px Base Unit)

| Token | Value | Usage |
|---|---|---|
| `--space-0` | `0px` | Reset |
| `--space-1` | `4px` | Tight icon-text gap, inline badge offset |
| `--space-2` | `8px` | Compact control gap, chip padding, label-to-input gap |
| `--space-3` | `12px` | Table cell vertical/horizontal compact padding, inline group gap |
| `--space-4` | `16px` | Standard mobile page gutter, form field vertical gap, card compact padding |
| `--space-5` | `20px` | Comfortable student card padding |
| `--space-6` | `24px` | Desktop card padding, section vertical gap, dashboard grid gutter |
| `--space-8` | `32px` | Major section break, modal body padding |
| `--space-10` | `40px` | Public page band spacing |
| `--space-12` | `48px` | Minimum Student touch target height / hero spacing |
| `--space-16` | `64px` | Marketing hero vertical padding |

---

## 4. Layout Grid, Container Widths & Breakpoints

| Token | Min Width | Target Devices | Columns | Gutter | Page Margin |
|---|---:|---|---:|---:|---:|
| `--bp-xs` | `320px` | Compact Android phones | `4` | `12px` | `16px` |
| `--bp-sm` | `480px` | Large phones | `4` | `16px` | `16px` |
| `--bp-md` | `768px` | Tablets (portrait) | `8` | `16px` | `24px` |
| `--bp-lg` | `1024px` | Tablets (landscape) / small laptops | `12` | `20px` | `24px` |
| `--bp-xl` | `1280px` | Standard desktop workbench | `12` | `24px` | `32px` |
| `--bp-2xl` | `1536px` | Wide monitors | `12` | `24px` | `32px` |

- **Max Content Widths:** Student Portal (`1040px` centred; single-column forms `640px`), Public Pages (`1200px`), University Dashboard (`1440px`), Lab / Ops / QA Workbenches (`1600px` fluid full-width option for dense tables).
- **Sidebar Widths:** Expanded `256px`, Collapsed Icon Rail `72px`, Top Utility Bar `60px` (`56px` mobile), Student Bottom Tab Bar `64px` (+ safe-area inset).

---

## 5. Border Radius, Elevation & Z-Index

### 5.1 Border Radius

| Token | Value | Usage |
|---|---|---|
| `--radius-xs` | `4px` | Checkboxes, small tags, code snippets |
| `--radius-sm` | `6px` | Compact workbench inputs, dense table badges |
| `--radius-md` | `8px` | Standard buttons, inputs, select menus, alerts |
| `--radius-lg` | `12px` | Cards, panels, chart frames, tables |
| `--radius-xl` | `16px` | Modals, slide-over sheets, squircle icon tiles |
| `--radius-full` | `9999px` | Status pills, avatars, step indicators |

### 5.2 Elevation & Shadows (Subtle Indigo-Tinted)

| Token | Value | Usage |
|---|---|---|
| `--shadow-none` | `none` | Flat canvas elements, dense bordered tables |
| `--shadow-xs` | `0 1px 2px rgba(39, 41, 104, 0.05)` | Interactive cards, inputs on focus |
| `--shadow-sm` | `0 2px 6px rgba(39, 41, 104, 0.07)` | Dropdown menus, tooltips, floating banners |
| `--shadow-md` | `0 8px 24px rgba(39, 41, 104, 0.10)` | Slide-over drawers, popovers |
| `--shadow-lg` | `0 16px 40px rgba(39, 41, 104, 0.16)` | Blocking modals, critical confirmation dialogs |

### 5.3 Z-Index Scale

| Token | Value | Layer |
|---|---:|---|
| `--z-base` | `0` | Page canvas & cards |
| `--z-sticky` | `10` | Sticky table headers & filter bars |
| `--z-nav` | `20` | Sidebar, top utility bar, mobile bottom bar |
| `--z-banner` | `30` | Persistent `SYNTHETIC DEMO DATA` / offline connectivity strip |
| `--z-dropdown` | `40` | Menus, popovers, comboboxes |
| `--z-modal` | `50` | Modals, drawers, backdrop scrim |
| `--z-toast` | `60` | Transient status announcements |
| `--z-skip` | `70` | Keyboard skip-to-main-content link |

---

## 6. Motion & Reduced-Motion Tokens

Keep animation purposeful, crisp, and calm — never bouncy or distracting in clinical workflows.

| Token | Value | Usage |
|---|---|---|
| `--duration-fast` | `120ms` | Hover colour, checkbox/toggle, focus transition |
| `--duration-base` | `180ms` | Tab indicator, dropdown fade/slide, tooltip |
| `--duration-slow` | `260ms` | Drawer slide, modal enter, accordion height |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default UI transitions |
| `--ease-decelerate` | `cubic-bezier(0, 0, 0.2, 1)` | Elements entering view |
| `--ease-accelerate` | `cubic-bezier(0.4, 0, 1, 1)` | Elements leaving view |

**Mandatory Reduced-Motion Rule:** Under `@media (prefers-reduced-motion: reduce)`, collapse `--duration-*` to `0.01ms`, disable transform slides/skeleton shimmer animations, and rely on crisp instant state changes.

---

## 7. Conceptual CSS Custom-Property Reference (Documentation Only)

```css
/* DOCUMENTATION REFERENCE ONLY — DO NOT COPY AS PRODUCTION FILE UNTIL DEV STARTS */
:root {
  /* Supplied Brand Primitives (SRC-002 — Untouched) */
  --color-brand-indigo: #3B3E95;
  --color-brand-teal: #54C1C9;
  --color-brand-lavender: #7A6FB8;
  --color-brand-dark-indigo: #272968;
  --color-brand-charcoal: #333333;
  --color-brand-canvas: #F4F7FB;

  /* Proposed Accessible Extensions (DEC-008) */
  --color-indigo-hover: #2F317B;
  --color-indigo-tint: #ECEEF8;
  --color-teal-text: #1D6F77;
  --color-teal-hover: #16585F;
  --color-teal-border: #2B8790;
  --color-teal-tint: #E8F7F8;
  --color-lavender-text: #5E5399;
  --color-lavender-tint: #F5F0FA;

  /* Semantic Surfaces & Text */
  --surface-canvas: #F4F7FB;
  --surface-default: #FFFFFF;
  --surface-muted: #EBF0F7;
  --surface-deep: #272968;
  --text-primary: #333333;
  --text-heading: #272968;
  --text-secondary: #4F5B6B;
  --border-subtle: #D8E0EB;
  --border-strong: #6E7C91;
  --focus-ring-light: #3B3E95;
  --focus-ring-dark: #54C1C9;

  /* Non-Punitive Presumptive Positive Status */
  --status-presumptive-text: #6B3FA0;
  --status-presumptive-bg: #F5F0FA;
  --status-presumptive-border: #7A6FB8;

  /* Typography (PROPOSED — DEC-011) */
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  /* Spacing & Shape */
  --space-unit: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-fast: 0.01ms;
    --duration-base: 0.01ms;
    --duration-slow: 0.01ms;
  }
}
```
