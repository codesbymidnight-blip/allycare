# Ally Care — Accessibility Guidelines (WCAG 2.2 AA)

| Field | Value |
|---|---|
| **Document ID** | `DSN-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Inclusive Design & QA Lead |
| **Source References** | `SRC-001` (Sections 15–16), `SRC-002`, W3C WCAG 2.2 Level AA Standard |
| **Dependencies** | [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md), [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md), [`RESPONSIVE_DESIGN.md`](RESPONSIVE_DESIGN.md) |

---

## 1. Accessibility Commitment & Target

**Target Standard:** **WCAG 2.2 Level AA** across all 5 workspaces (`Student`, `Laboratory`, `University`, `Operations`, `Quality & Audit`) and public/authentication pages.

Accessibility is not optional polish in healthcare coordination: students reading screening results under stress, users with low vision or colour-vision deficiency, keyboard-only lab technicians processing queues, and users on low-contrast outdoor mobile screens all depend on clear, perceivable, operable, understandable, and robust interfaces.

---

## 2. Verified Brand Colour Contrast Audit & Mandatory Remediation (`DEC-008`)

All ratios are calculated mathematically using the **WCAG 2.2 relative luminance formula**.

### 2.1 Supplied Palette (`SRC-002`) — Compliance Verdict

| Foreground | Background | Ratio | SC 1.4.3 Normal (`≥4.5:1`) | SC 1.4.3 Large (`≥3.0:1`) | SC 1.4.11 UI/Graphics (`≥3.0:1`) | Rule |
|---|---|---:|:---:|:---:|:---:|---|
| `#3B3E95` | `#FFFFFF` | **9.09:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#3B3E95` | `#F4F7FB` | **8.46:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#272968` | `#FFFFFF` | **13.10:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#272968` | `#F4F7FB` | **12.19:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#333333` | `#FFFFFF` | **12.63:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#333333` | `#F4F7FB` | **11.76:1** | PASS (AAA) | PASS | PASS | Unrestricted |
| `#54C1C9` | `#FFFFFF` | **2.13:1** | **FAIL** | **FAIL** | **FAIL** | **Blocked for text/links/controls/icons on white** |
| `#54C1C9` | `#F4F7FB` | **1.98:1** | **FAIL** | **FAIL** | **FAIL** | **Blocked for text/links/controls/icons on canvas** |
| `#54C1C9` | `#272968` | **6.14:1** | **PASS (AA)** | PASS | PASS | Approved for text, active icons & focus rings on `#272968` |
| `#54C1C9` | `#3B3E95` | **4.27:1** | **FAIL** | PASS | PASS | Large display text (`≥24px` or `≥18.66px bold`) & icons only |
| `#7A6FB8` | `#FFFFFF` | **4.38:1** | **FAIL** | PASS | PASS | Large text, non-text borders, chart series & shapes only |
| `#7A6FB8` | `#F4F7FB` | **4.08:1** | **FAIL** | PASS | PASS | Large text, non-text borders, chart series & shapes only |
| `#7A6FB8` | `#272968` | **2.99:1** | **FAIL** | **FAIL** | **FAIL (borderline)** | Decorative low-opacity motif only on Dark Indigo |

### 2.2 Mandatory Accessible Extensions (`PROPOSED` — `DEC-008`)

| Use Case on Light Surface (`#FFFFFF` / `#F4F7FB`) | Blocked Raw Token | Mandatory Accessible Token | Verified Ratio |
|---|---|---|---:|
| Teal links, inline labels, small icons | `#54C1C9` (`2.13:1` / `1.98:1`) | **`#1D6F77`** (`teal-text-accessible`) | **5.85:1 / 5.44:1** |
| Teal borders / active chart strokes | `#54C1C9` (`2.13:1`) | **`#2B8790`** (`teal-border-accessible`) | **4.22:1 / 3.93:1** |
| Lavender text / links / callout headings | `#7A6FB8` (`4.38:1` / `4.08:1`) | **`#5E5399`** (`lavender-text-accessible`) | **6.62:1 / 6.16:1** |
| Form input & checkbox borders | Light grey (`<3:1`) | **`#6E7C91`** (`border-strong`) | **4.24:1 / 3.94:1** |
| Secondary / helper / denominator text | Faint grey (`<4.5:1`) | **`#4F5B6B`** (`text-secondary`) | **6.91:1 / 6.43:1** |
| Presumptive positive badge text on `#F5F0FA` | Alarm red (punitive) | **`#6B3FA0`** on `#F5F0FA` | **6.59:1** |
| Pending badge text on `#FFF6E5` | Raw amber | **`#8A5300`** on `#FFF6E5` | **5.90:1** |
| Verified / Negative badge text on `#ECFDF3` | Raw green | **`#166534`** on `#ECFDF3` | **6.76:1** |
| Technical Error badge text on `#FEF2F2` | Bright red | **`#991B1B`** on `#FEF2F2` | **7.60:1** |
| Synthetic Demo badge text on `#FDE68A` | Light text | **`#272968`** on `#FDE68A` | **10.52:1** |

*(Also verified: White `#FFFFFF` on `#3B3E95` = `9.09:1`; `#272968` on `#54C1C9` = `6.14:1`; `#333333` on `#54C1C9` = `5.93:1`.)*

---

## 3. Non-Colour Encoding (SC 1.4.1)

Never rely on colour alone to differentiate status, required fields, chart series, or validation errors:
- **Status Badges:** Always combine **colour + icon + explicit text label** (`Presumptive Positive · Confirmatory Required`).
- **Form Validation:** Error state shows **red border (`#C53030`) + error icon + inline explanatory message** linked via `aria-describedby`.
- **Required Fields:** Explicit `(Required)` text or `*` explained in form header legend — never colour tint alone.
- **Charts:** Multi-series line/bar charts combine **hue + stroke dash pattern / marker shape + direct value label + accessible `<table>` fallback toggle**. Suppressed `<k` cohorts use **hatched diagonal stripes + text `<k`**, never an unlabelled blank bar.
- **Result History Diffs:** Additions/corrections carry explicit `[PREVIOUS]` / `[CORRECTED]` text tags alongside subtle shading.

---

## 4. Keyboard Navigation & Focus Management (SC 2.1.1, 2.1.2, 2.4.7, 2.4.11)

- **100% Keyboard Operable:** Every action (booking slots, consent checkboxes, queue filtering, MLS release modal, chart data table toggle, audit export) must work cleanly with `Tab`, `Shift+Tab`, `Enter`, `Space`, Arrow keys, and `Esc`.
- **Skip Link:** Provide a visible-on-focus `"Skip to main content"` link as the first tab stop on every workspace layout (`z-index: 70`).
- **Focus-Visible Indicator:**
  - Light surfaces: `2px solid #3B3E95` with `2px` offset (`9.09:1`).
  - Dark `#272968` surfaces: `2px solid #54C1C9` with `2px` offset (`6.14:1`).
  - **Never** set `outline: none` without a verified `≥3:1` replacement.
- **Focus Not Obscured (WCAG 2.2 SC 2.4.11):** Sticky headers (`60px`) and Student mobile bottom nav (`64px`) must apply `scroll-padding-top` / `scroll-padding-bottom` so keyboard-focused inputs are never hidden behind fixed chrome.
- **Modals & Drawers:** Move focus inside dialog on open; trap focus inside; return focus to triggering button on close; close via `Esc` (with confirm prompt if unsaved edits).
- **Lab Queue Power Usage:** Support predictable tab order and shortcut-safe search input focus without hijacking native screen-reader single-letter navigation keys.

---

## 5. Screen Reader & Semantic HTML Standards

- **Landmarks:** Every page uses `<header>`, `<nav aria-label="...">`, `<main id="main">`, `<aside>` (where applicable), and `<footer>`.
- **Heading Hierarchy:** Exactly one `<h1>` per screen matching document `<title>` (e.g., `"My Screening Results — Ally Care"` — **never** include clinical result text inside `<title>` to protect privacy in browser history/tabs!). Strict sequential order (`h1 → h2 → h3`).
- **Tables:** Use native `<table>`, `<caption>` (sr-only acceptable), `<thead>`, `<th scope="col|row">`, and `aria-sort` on sortable headers.
- **Live Regions:**
  - Queue updates / filter counts / save confirmations → `aria-live="polite"`.
  - Critical validation or network/payment errors → `role="alert"` (`aria-live="assertive"` sparingly).
  - **Privacy Rule:** Live announcements & toast alerts never speak out sensitive result classifications (say `"Your screening status has been updated. Review your Results page."`).
- **Meaningful Alt Text:** Decorative ribbon motifs & background grids use `alt=""` and `aria-hidden="true"`. Logos use `"Ally Care"`. Informative SVGs/charts include `<title>` + `<desc>` and an adjacent data table toggle.
- **Language Attribute:** Root HTML sets `<html lang="en-NG">` (or `en`).

---

## 6. Target Size, Dragging, Auth & Reflow (WCAG 2.2 Additions)

| Criterion | Requirement | Ally Care Standard |
|---|---|---|
| **SC 2.5.8 Target Size** | Minimum `24×24px` (with spacing exceptions) | **Minimum `44×44px`** mobile / **`36×36px`** compact desktop (`48px` Student primary CTAs) |
| **SC 2.5.7 Dragging Movements** | Provide single-pointer alternative to drag | No drag-only interactions (e.g., slot calendars, table columns, file uploads use click/keyboard controls) |
| **SC 3.3.8 Accessible Authentication** | No cognitive puzzle tests; allow paste & password managers | Support password-manager autofill, paste into OTP/MFA fields, passkey/magic-link friendly design; **never** block paste on passwords/emails/codes |
| **SC 3.3.7 Redundant Entry** | Don't force users to re-type same info in one flow | Pre-fill student profile/eligibility details within authenticated booking sessions |
| **SC 1.4.4 Resize Text** | Readable up to `200%` text zoom | Relative `rem` sizing, fluid wrapping containers, zero fixed-height text clipping |
| **SC 1.4.10 Reflow** | No 2D scrolling at `320px` width / `400%` zoom | Single-column mobile flow; only genuine 2D data tables permitted framed scroll |
| **SC 2.3.1 Three Flashes** | No content flashing `>3×/sec` | Strictly zero flashing/pulsing alerts |
| **SC 2.3.3 Motion** | Honour `prefers-reduced-motion` | Collapse transitions to `0.01ms`, halt skeleton shimmer |

---

## 7. Cognitive Accessibility & Plain-Language Clinical Copy

- Target **clear, calm, plain English** (roughly Grade 8–10 reading level for Student Portal consent and result guidance).
- Explain medical/regulatory acronyms on first use (e.g., *"Gas Chromatography–Mass Spectrometry (GC-MS) confirmatory lab test"*, *"Medical Laboratory Science Council of Nigeria (MLSCN)"*, *"West Africa Time (WAT)"*).
- Break complex tasks (onboarding → consent → payment → slot booking) into short, single-focus steps with visible progress.
- **Session Timeout Warning (SC 2.2.1):** Warn users `≥2 minutes` before idle session expiry with a keyboard-accessible `"Extend Session"` button (especially important for labs drafting intake notes or students reading consent notices).

---

## 8. Accessibility Testing & Acceptance Checklist (`TC-ACC-xx`)

*(Cross-referenced to `docs/10-quality-assurance/`)*

- [ ] `TC-ACC-01`: Automated scan (`axe-core` / Lighthouse A11y) returns zero critical/serious contrast or ARIA violations across all 50 screens.
- [ ] `TC-ACC-02`: Manual contrast check confirms zero `#54C1C9` or `#7A6FB8` body text/links on `#FFFFFF` or `#F4F7FB`.
- [ ] `TC-ACC-03`: Complete Student booking flow (`SCR-STU-01 → SCR-STU-05`) using **keyboard only** with visible focus rings and no traps.
- [ ] `TC-ACC-04`: Complete Lab intake + two-step MLS release flow (`SCR-LAB-02 → SCR-LAB-06`) using **keyboard only**.
- [ ] `TC-ACC-05`: Verify NVDA / VoiceOver screen-reader navigation on `SCR-STU-03` (Consent), `SCR-STU-07` (Presumptive Positive card), and `SCR-UNI-01` (Aggregate Chart + Table Toggle).
- [ ] `TC-ACC-06`: Confirm `200%` text zoom and `320px` reflow (`400%` zoom) with zero overlapping text or clipped CTAs.
- [ ] `TC-ACC-07`: Confirm greyscale / colour-blindness simulation (`deuteranopia`, `protanopia`, `tritanopia`) keeps every status badge & chart series distinguishable.
- [ ] `TC-ACC-08`: Confirm `prefers-reduced-motion: reduce` disables transitions/shimmers across all skeletons, drawers, and modals.
- [ ] `TC-ACC-09`: Confirm paste/autofill works cleanly on login, OTP, and payment forms (SC 3.3.8).
- [ ] `TC-ACC-10`: Confirm non-colour/non-punitive verification on `AC-PRESUMP-CARD` (screen readers announce *"Presumptive positive, preliminary screen only, confirmatory testing required"*).
