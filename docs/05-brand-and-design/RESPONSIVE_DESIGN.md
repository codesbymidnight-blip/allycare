# Ally Care — Responsive Design & Low-Bandwidth Strategy

| Field | Value |
|---|---|
| **Document ID** | `DSN-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Frontend & Product Design Lead |
| **Source References** | `SRC-001` (Sections 4, 11–12, 15) |
| **Dependencies** | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

---

## 1. Nigerian Device & Connectivity Context

Ally Care is designed **mobile-first** for the **Student Portal** and **public onboarding**, while ensuring **desktop-optimised clinical/operational efficiency** for partner labs, university leads, internal ops, and QA reviewers.

**Design Assumptions (`PROPOSED` engineering calibration):**
- **Student Devices:** Predominantly mid-range and entry-level Android smartphones (`360×800`, `390×844`, `412×915` portrait CSS viewports), modest RAM, smaller screens, sometimes high ambient sunlight on campuses.
- **Networks:** Variable 3G/4G LTE campus connectivity, brief packet loss during peak registration/orientation windows, metered mobile data plans.
- **Partner Lab & Institutional Devices:** Shared desktop monitors (`1280×720` to `1920×1080`), occasional `1024×768` reception tablets for QR/code check-in, standard office printers (black-and-white / greyscale laser receipts & audit reports).

---

## 2. Breakpoint System & Layout Adaptation

| Tier | Breakpoint | Columns | Margin | Gutter | Workspace Emphasis |
|---|---:|---:|---:|---:|---|
| **`xs`** | `320px–479px` | `4` | `16px` | `12px` | Student Portal primary target; single-column stacked cards; full-width primary CTAs |
| **`sm`** | `480px–767px` | `4` | `16px` | `16px` | Large phones, landscape phones; 2-up mini stat tiles max |
| **`md`** | `768px–1023px` | `8` | `24px` | `16px` | Tablets; collapsible drawer nav; horizontal-scroll framed tables |
| **`lg`** | `1024px–1279px` | `12` | `24px` | `20px` | Small laptops & lab bench tablets; sidebar icon rail (`72px`) or compact expanded |
| **`xl`** | `1280px–1535px` | `12` | `32px` | `24px` | Standard Lab / University / Ops / QA desktop workbench |
| **`2xl`** | `≥1536px` | `12` | `32px` | `24px` | Wide monitors; fluid table width capped cleanly at `1600px` (`Student` stays `1040px`) |

---

## 3. Workspace Navigation Transformations

```mermaid
flowchart TD
    Stu["Student Portal"] --> StuM["xs-sm: Top Bar + Fixed 5-Tab Bottom Bar"]
    Stu --> StuD["md-xl: Clean Top Nav inside 1040px Centred Shell"]

    Lab["Laboratory Portal"] --> LabM["xs-md: Drawer Nav + Scan/Lookup First + Card Queue"]
    Lab --> LabD["lg-2xl: Dark Indigo Sidebar + Multi-Column Queue Table"]

    Uni["University Dashboard"] --> UniM["xs-md: Drawer Nav + Stacked KPI & Scrollable Charts"]
    Uni --> UniD["lg-2xl: Light Sidebar + Sticky Filter Bar + 2-Col Chart Grid"]

    Ops["Operations Console"] --> OpsM["xs-md: Drawer Nav + Alert List + Single Detail View"]
    Ops --> OpsD["lg-2xl: Dark Indigo Sidebar + Split List/Detail Control Tower"]

    QA["Quality & Audit"] --> QAM["xs-md: Drawer Nav + Vertical Evidence Timeline Cards"]
    QA --> QAD["lg-2xl: Neutral Rail + Tabular Ledger + Side-by-Side Diff"]
```

### Safe-Area Handling
Fixed bottom tab bars (Student Portal) and sticky primary CTA footers **must** apply CSS `env(safe-area-inset-bottom)` padding so gesture bars on modern Android/iOS phones never overlap primary actions.

---

## 4. Data Table & Complex View Degradation

| Viewport | Behaviour | Rules |
|---|---|---|
| **`≥1280px` (`xl+`)** | Full multi-column `AC-TABLE` with sticky headers & inline row actions | Right-align numeric/currency columns (`tabular-nums`); monospace IDs |
| **`768px–1279px` (`md–lg`)** | Framed horizontal scroll container with **sticky first ID/Name column** | Subtle edge scroll shadow cues horizontal overflow; keep primary status visible |
| **`<768px` (`xs–sm`) — Student** | **Transform rows into stacked summary cards** (max 3–4 key fields + status pill + chevron) | Full details load on dedicated screen or bottom sheet |
| **`<768px` (`xs–sm`) — Lab/Ops/QA** | Framed horizontal scroll OR toggleable compact card list for quick lookups | Never silently drop mandatory clinical warnings, timestamps, or status badges |

---

## 5. Touch Targets, Input Ergonomics & Fluid Sizing

- **Touch Targets:** Minimum **`44×44 px`** on all mobile interactive elements (WCAG 2.2 SC 2.5.8 floor is `24×24 px`; Ally Care enforces `48px` height on primary Student buttons, `44px` on icons/nav tabs/chips).
- **Spacing Between Targets:** Minimum **`8px`** gap between adjacent buttons/chips to avoid mis-taps during check-in or consent acceptance.
- **Mobile Form Ergonomics:**
  - Use appropriate keyboard types (`inputmode="numeric"` for OTP/verification codes, `type="email"` for institutional email, `type="tel"` for Nigerian phone numbers `+234`).
  - Place primary `"Continue"` CTA in a clean **non-obscuring bottom action bar** on multi-step booking flows.
  - Ensure **no horizontal scrolling** at `320px` width or `400%` browser zoom on non-tabular pages (WCAG 2.2 SC 1.4.10).
- **Fluid Typography:** Display/H1 headings scale modestly (`22px` mobile → `24px` workspace desktop; public hero `26px` → `32px`). Body text **never shrinks below `14px` desktop / `16px` Student mobile** (prevents iOS Safari auto-zoom on focused inputs!).

---

## 6. Low-Bandwidth & Resilience Patterns

| Concern | Specification |
|---|---|
| **Payload Discipline** | Prefer SVG vector icons/marks and CSS patterns over heavy hero rasters. Compress unavoidable images to WebP/AVIF with explicit `width`/`height` attributes (prevents CLS). |
| **Font Loading** | Self-host subsetted Latin + `₦` (U+20A6) variable WOFF2 font with `font-display: swap`; UI remains crisp immediately on system fallback stack. |
| **Optimistic UI Prohibition** | **Never** optimistically show `"Payment Confirmed"` or `"Result Released"` before server confirmation. Show clear `"Verifying with payment provider…"` / `"Submitting release…"` spinner + idempotent retry. |
| **Unstable Network Recovery** | Preserve form draft inputs in memory/local session storage *(excluding sensitive clinical values on shared devices!)* when connectivity drops mid-booking. Provide explicit offline banner + retry control. |
| **Duplicate Submission Guard** | Disable CTA on submit + send client-generated idempotency key for booking, payment init, intake, and result-release POST requests. |
| **Low-Data Friendly Dashboards** | Avoid auto-polling heavy charts every second; show explicit `last_updated_at` timestamp + manual `Refresh` control (optional lightweight 60s refresh for Lab queue only when tab is visible). |
| **Print & Receipt Fidelity** | Provide clean `@media print` layouts for `SCR-STU-05` receipts, `SCR-STU-06` booking pass (QR/code), and `SCR-QA-05` evidence packets — white background, dark `#000000`/`#272968` ink, hidden navigation chrome, explicit timestamp & disclaimers. |

---

## 7. Multi-Viewport QA Verification Matrix (`PROPOSED`)

Before shipping any screen, test across:
1. **`360×800`** portrait (budget Android Chrome — Student Portal critical path)
2. **`390×844`** portrait (iOS Safari — safe-area, input zoom check)
3. **`768×1024`** portrait tablet (University/Lab drawer transitions)
4. **`1024×768`** landscape tablet (Lab check-in bench)
5. **`1280×720`** laptop (Ops/QA/Lab standard density)
6. **`1440×900`** desktop (University executive dashboard)
7. **`320px` CSS width / `400%` zoom** (WCAG 1.4.10 reflow verification)
8. **Slow 3G throttling** (verify loading skeletons, timeout handling, zero double-payment race)
