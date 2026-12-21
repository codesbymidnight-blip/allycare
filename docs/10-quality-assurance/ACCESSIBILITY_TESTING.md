# Ally Care — Accessibility Testing Plan (WCAG 2.2 AA)

| Field | Value |
|---|---|
| **Document ID** | `QA-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Inclusive Design & QA Leads |
| **Source References** | `SRC-001` (Sections 15–16), `SRC-002`, W3C WCAG 2.2 Level AA |
| **Dependencies** | [`../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md), [`../05-brand-and-design/DESIGN_TOKENS.md`](../05-brand-and-design/DESIGN_TOKENS.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md), [`QA_STRATEGY.md`](QA_STRATEGY.md) |

> **Screen-ID Alignment Note:** Test screen references below match the canonical 50-screen map in [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`SCR-STU-03` Consent, `SCR-STU-04` Payment, `SCR-STU-06` Booking, `SCR-STU-07` Results, `SCR-STU-08` Confirmatory Pathway) and [`../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md). *(Minor doc audit note: [`../04-user-experience/USER_STORIES.md`](../04-user-experience/USER_STORIES.md) lists shifted `SCR-STU` numbers on several stories; UX Lead should reconcile those IDs to `SCREEN_INVENTORY.md` prior to frontend scaffolding.)*

---

## 1. Accessibility Verification Approach

**Target Standard:** **WCAG 2.2 Level AA** across public/auth pages and all 5 Ally Care workspaces (50 screens total).

Automated tools catch roughly **30–40%** of real accessibility defects. Ally Care therefore combines **three complementary verification tiers**:

1. **Automated Scanning (Every UI PR & Release):**
   - `@axe-core/playwright` integrated into E2E workflows scanning rendered DOM states (initial load, form validation error state, open modal/drawer, populated table, empty state, and `SYNTHETIC` banner).
   - **Lighthouse CI** accessibility audit budget (`>= 95` target score, **0** critical/serious contrast or ARIA failures; score alone never substitutes for manual testing).
   - Static design-token / CSS lint rule flagging prohibited raw `#54C1C9` or `#7A6FB8` foreground usage on light surfaces (`#FFFFFF` / `#F4F7FB`).
2. **Manual Keyboard, Visual & Reflow Testing (Every Release / Major UI Change):**
   - Full keyboard-only traversal (`Tab`, `Shift+Tab`, `Enter`, `Space`, Arrow keys, `Esc`) verifying focus order, skip link, modal focus trapping, return focus, and **WCAG 2.2 SC 2.4.11 Focus Not Obscured** against fixed headers (`60px`) and Student mobile bottom navigation (`64px`).
   - Colour-blindness emulation (`deuteranopia`, `protanopia`, `tritanopia`, greyscale), `200%` text resize, `320px` / `400%` zoom reflow, and `prefers-reduced-motion: reduce`.
3. **Assistive Technology & Real-Device Testing (Pre-Gate A & Pre-Gate B):**
   - **Desktop:** **NVDA** (Windows + Chrome/Firefox) across consent, lab release gate, university chart+table toggle, and audit log tables.
   - **Mobile:** **TalkBack on a mid-range Android device** (reflecting primary Nigerian student handset usage) over `360px` viewport covering login/MFA, consent, payment, slot booking, and reading a `Presumptive Positive` result card. *(VoiceOver on iOS/macOS recommended additionally when available.)*

---

## 2. Verified Brand Colour Contrast Reference (`DEC-008`)

Directly enforced from [`../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md) §2:

| Token Pair | Ratio | Status | QA Verification Rule |
|---|---:|---|---|
| `#3B3E95` on `#FFFFFF` / `#F4F7FB` | `9.09:1` / `8.46:1` | **PASS (AAA)** | Approved for text, primary buttons, and light-surface focus rings (`2px solid #3B3E95`). |
| `#272968` on `#FFFFFF` / `#F4F7FB` | `13.10:1` / `12.19:1` | **PASS (AAA)** | Approved for dark surface rails, headings, and high-contrast text (e.g., Synthetic banner `#272968` on `#FDE68A` = `10.52:1`). |
| `#333333` on `#FFFFFF` / `#F4F7FB` | `12.63:1` / `11.76:1` | **PASS (AAA)** | Approved for body copy. |
| `#54C1C9` on `#FFFFFF` / `#F4F7FB` | **`2.13:1` / `1.98:1`** | **FAIL** | **Hard blocker (`P2`/`P1` on primary CTAs):** Must **NEVER** be used for text, links, controls, or meaningful icons on white or light canvas! |
| `#54C1C9` on `#272968` | **`6.14:1`** | **PASS (AA)** | Approved on Dark Indigo `#272968` sidebar/auth surfaces for active icons, text highlights, and focus rings. |
| **`#1D6F77`** (`teal-text-accessible`) on `#FFFFFF` / `#F4F7FB` | **`5.85:1` / `5.44:1`** | **PASS (AA)** | Mandatory replacement for teal links, inline labels, and small icons on light surfaces. |
| `#7A6FB8` on `#FFFFFF` / `#F4F7FB` | `4.38:1` / `4.08:1` | **FAIL (normal text)** | Allowed only for large text/non-text borders/chart series; use **`#5E5399`** (`6.62:1` / `6.16:1`) for normal text/links. |
| Presumptive Positive badge (`#6B3FA0` on `#F5F0FA`) | `6.59:1` | **PASS (AA)** | Non-punitive calm purple — never alarming punitive red. |

---

## 3. Accessibility Test Case Specifications (`TC-ACC-01` – `TC-ACC-10`)

Aligned 1-to-1 with [`../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md) §8:

| Test ID | Title & WCAG Criterion | Target Screens | Test Steps | Expected Result | Method / Tool | Priority |
|---|---|---|---|---|---|---|
| `TC-ACC-01` | **Zero automated contrast/ARIA violations across 50 screens** (SC 1.3.1, 1.4.3, 4.1.2) | All `SCR-PUB-01..06`, `SCR-STU-01..10`, `SCR-LAB-01..09`, `SCR-UNI-01..08`, `SCR-OPS-01..10`, `SCR-QA-01..07` | 1. Run `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) across all 50 routes in desktop (`1280px`) and mobile (`360px`) viewports including validation error states & open dialogs. 2. Run Lighthouse CI on key landing/portal screens. | **0** critical or serious violations; every page has `<html lang="en-NG">` (or `en`), landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), sequential `h1 → h2 → h3`, native `<table>` headers (`<th scope>`), and zero clinical text inside `<title>`. | Automated (`axe-core` + Lighthouse CI) | `P1` |
| `TC-ACC-02` | **Brand palette contrast compliance (`#54C1C9` / `#7A6FB8` guard)** (SC 1.4.3, 1.4.11, `DEC-008`) | All light-surface views (`#FFFFFF` / `#F4F7FB`) & `#272968` dark rails | 1. Run computed-style audit + manual eyedropper check across buttons, links, form borders, helper copy, and badge components. 2. Inspect `#272968` sidebar active states & `SYNTHETIC` banner. | **0** instances of `#54C1C9` (`2.13:1` / `1.98:1`) or `#7A6FB8` (`4.38:1` / `4.08:1`) used for normal text/links/small icons on `#FFFFFF` or `#F4F7FB`. Light-surface teal uses **`#1D6F77`** (`5.85:1`/`5.44:1`); light lavender text uses **`#5E5399`**; `#54C1C9` appears only on `#272968` (`6.14:1`) or decorative/large non-text motifs; form borders `>= 3:1` (`#6E7C91`). | Automated CSS check + Manual contrast meter | `P1` |
| `TC-ACC-03` | **Student booking flow — keyboard-only & focus-not-obscured** (SC 2.1.1, 2.1.2, 2.4.7, 2.4.11) | `SCR-STU-01` → `SCR-STU-03` (Consent) → `SCR-STU-04` (Payment) → `SCR-STU-06` (Booking) | 1. Unplug/ignore mouse. Start at page top and press `Tab`. 2. Confirm `"Skip to main content"` appears first and jumps past nav. 3. Complete consent checkboxes, checkout initiation (mock), lab/slot selection, and pass view via `Tab`/`Shift+Tab`/`Enter`/`Space`/`Esc`. 4. Scroll mid-page with fixed `60px` header and `64px` mobile bottom nav active. | 100% operable with zero keyboard traps; visible `2px solid #3B3E95` focus ring on light surfaces (`2px solid #54C1C9` on `#272968`); focused controls are **never** clipped/hidden beneath sticky header or bottom nav (`scroll-padding` verified); zero drag-only controls (SC 2.5.7). | Manual Keyboard + Playwright focus test | `P1` |
| `TC-ACC-04` | **Lab intake & dual-step MLS release — keyboard-only** (SC 2.1.1, 2.1.2, 2.4.3, 2.4.7) | `SCR-LAB-02` → `SCR-LAB-03` → `SCR-LAB-05` → `SCR-LAB-06` | 1. Navigate queue, check in synthetic student, issue pseudonym ID, enter draft preliminary assay, open MLS authorisation modal, cancel via `Esc`, reopen and authorise via keyboard only. 2. Confirm session-timeout warning modal (`SC 2.2.1`) appears `>= 2 min` pre-expiry with focusable `"Extend Session"`. | Focus moves inside modal on open, stays trapped inside, returns cleanly to triggering button on close; shortcut/search never hijacks native screen-reader single-letter keys; predictable linear tab order across dense queue tables. | Manual Keyboard + Playwright | `P1` |
| `TC-ACC-05` | **Screen-reader walkthrough (NVDA + TalkBack on mid-range Android)** (SC 1.3.1, 4.1.2, 4.1.3) | `SCR-STU-03` (Consent), `SCR-STU-07` (Presumptive Result Card), `SCR-UNI-01` (Aggregate Chart + Table Toggle) | 1. Navigate consent form errors & checkboxes using **NVDA** (desktop) and **TalkBack** (mid-range Android Chrome). 2. Open `SCR-STU-07` with `presumptive_positive` state; trigger toast/live region update. 3. Navigate `SCR-UNI-01` chart & toggle accessible `<table>` fallback. | Form labels, required state, and `aria-describedby` errors announced accurately; `aria-live="polite"` / `role="alert"` announce updates **without speaking sensitive result classifications** in generic toasts; chart exposes `<title>`/`<desc>` and keyboard-operable data table with suppressed `<k>` text clearly read aloud. | Manual NVDA + Android TalkBack | `P1` |
| `TC-ACC-06` | **`200%` text zoom, `320px` / `400%` reflow & `44–48px` touch targets** (SC 1.4.4, 1.4.10, 2.5.8) | `SCR-PUB-02`, `SCR-STU-01`, `SCR-STU-03`, `SCR-STU-06`, `SCR-STU-07`, `SCR-UNI-01`, `SCR-LAB-03` | 1. Set viewport to `320px` width (equivalent to `1280px` at `400%` zoom) and separately apply `200%` text-only zoom. 2. Measure hit-box dimensions of all Student mobile buttons, bottom-nav items, checkboxes, and slot chips. | Zero 2D horizontal scrolling (only legitimate wide data tables may scroll inside framed containers); zero overlapping/clipped text or buttons; mobile touch targets measure **`>= 44×44px`** (`48px` on primary Student CTAs); `>= 36×36px` minimum compact desktop targets; `16px` input font prevents iOS auto-zoom. | Manual + Playwright bounding-box assertion | `P1` |
| `TC-ACC-07` | **Non-colour status encoding & colour-blindness simulation** (SC 1.4.1) | All status badges, validation errors, `SCR-UNI-04` charts, `SCR-LAB-08` amendment diffs | 1. Enable Chrome DevTools vision emulation (`Achromatopsia / greyscale`, `Deuteranopia`, `Protanopia`, `Tritanopia`). 2. Inspect status badges (`Negative`, `Presumptive Positive`, `Pending`, `Rejected`, `Synthetic`), multi-series charts, suppressed `<k>` bars, and amendment history. | Every status remains unambiguously distinguishable via **icon + explicit text label** (never hue alone); chart series use dash patterns/markers + direct labels; `<k>` suppressed cells show **hatched stripes + `<k>` text**; result diffs carry `[PREVIOUS]` / `[CORRECTED]` text tags; required fields show explicit label/`*` legend. | Manual Emulation | `P1` |
| `TC-ACC-08` | **Reduced motion & zero flashing verification** (SC 2.3.1, 2.3.3) | Skeleton loaders, drawers, modals, transitions across all 5 workspaces | 1. Emulate `prefers-reduced-motion: reduce` in browser & OS settings. 2. Trigger page load skeletons, open/close drawers & modals, switch tabs, and inspect alert banners. | Transitions collapse cleanly (`~0.01ms`); skeleton shimmer animation halts; **0** flashing or pulsing alerts exceed `3×/sec` anywhere in the UI. | Playwright CSS/media check + Manual | `P2` |
| `TC-ACC-09` | **Paste-friendly accessible authentication & redundant entry** (SC 3.3.7, 3.3.8) | `SCR-PUB-02` (Sign In), `SCR-PUB-03` (Activation), `SCR-PUB-04` (MFA/OTP), `SCR-STU-04` (Payment) | 1. Paste password & email from clipboard/password manager on login. 2. Paste 6-digit OTP code into MFA/verification field. 3. Verify login requires no visual CAPTCHA puzzle blocking assistive tech (or provides accessible fallback). 4. Verify student details aren't re-asked repeatedly across onboarding → booking. | Paste & `autocomplete` attributes work smoothly on **all** email, password, and OTP/MFA fields (`onPaste` never blocked!); zero cognitive memory puzzle gates; authenticated booking pre-fills known verified profile fields. | Playwright + Manual | `P1` |
| `TC-ACC-10` | **Plain-language, non-stigmatising clinical copy & presumptive card** (Cognitive A11y + `SRC-001` Rules 6–8) | `SCR-STU-03` (Consent), `SCR-STU-07` (Results / `AC-PRESUMP-CARD`), `SCR-STU-08` (Confirmatory), `SCR-STU-09` (Appeals) | 1. Read student-facing consent, result, confirmatory, and appeal copy aloud with NVDA/TalkBack and run readability check. 2. Verify acronym definitions on first appearance (`GC-MS`, `LC-MS/MS`, `MLSCN`, `WAT`). 3. Confirm absence of stigmatising/punitive wording. | Plain, calm English (targeting Grade 8–10 reading level on Student Portal); `AC-PRESUMP-CARD` announces *"Presumptive positive, preliminary screen only, confirmatory testing required"*; **zero** words implying guilt, addiction, expulsion, or final diagnosis on preliminary screens; human appeal & non-punitive support paths clearly explained. | Manual Review + Screen Reader | `P0` |

---

## 4. Accessibility Defect Gate & Reporting

- Any failure in `TC-ACC-10` (misleading presumptive clinical copy) is **`P0`**.
- Any failure preventing a student or lab user from completing login/MFA, consent, payment, booking, or reading results by keyboard/screen reader (`TC-ACC-03`, `04`, `05`, `09`) is **`P1`**.
- Other WCAG 2.2 AA contrast/reflow/motion findings (`TC-ACC-01`, `02`, `06`, `07`, `08`) are **`P2`** (`P1` if affecting a primary Student Portal CTA) and must be logged with screenshot, screen ID, failing WCAG SC number, and remediation owner.
- Pre-Gate B release dossier must attach the latest `axe-core` JSON report, Lighthouse summary, and **signed manual NVDA + Android TalkBack checklist** confirming `TC-ACC-01`–`10` status.
