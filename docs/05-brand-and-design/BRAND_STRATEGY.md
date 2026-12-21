# AP Care — Brand Strategy

| Field | Value |
|---|---|
| **Document ID** | `BRD-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Brand & Product Establishment Team |
| **Source References** | `SRC-001` (Sections 1–4, 15, 18), `SRC-002` |
| **Dependencies** | [`../../docs/00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../../docs/00-foundation/source-register.md`](../00-foundation/source-register.md), [`../../docs/01-market-research/NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md) |

---

## 1. Strategic Context & Naming Caveat

**VERIFIED FACTS (`SRC-001`, `SRC-002`):**
- **Parent Organisation:** Ally Partners.
- **Working Product Name:** **AP Care** *(endorsed as **`AP Care — an Ally Partners platform`**; adopted 2026-12-21, superseding legacy `SRC-001` working name `Ally Care`).*
- **Proposed Operating Company:** AP Care Health Technologies Limited *(formerly proposed as Ally Care Health Technologies Limited in `SRC-001`; subject to CAC name reservation and incorporation clearance).*
- **Initial Market:** Recognised tertiary educational institutions in Nigeria (universities, polytechnics, and colleges of education), beginning with a single approved pilot institution before scaling.
- **Supplied Tagline:** `Coordinated Campus Healthcare` (`SRC-002`).

> [!WARNING]
> **Naming Governance & Acronym Rule (`DEC-001`, `RSK-001`):** Comparative research in [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md) superseded legacy `Ally Care` (direct conflict with BAS Group's `ALLYCare` / `ALLY Healthcare Limited`) and rejected `ap Care - App` and `Ally Partner Care`. **`AP Care`** is `PROPOSED` pending formal Nigerian IP/CAC legal clearance — **do not purchase final domains, submit app-store listings, file trademarks, or print signage until counsel clears `DEC-001`.** **Never abbreviate `AP Care` to standalone `APC`** (political party / `APC Cares` association in Nigeria).

---

## 2. Brand Architecture

**PROPOSED RECOMMENDATION:** Structure the brand portfolio cleanly to separate parent stewardship from product operations and allow future expansion beyond tertiary campuses without re-architecting the product identity.

```mermaid
flowchart TD
    Parent["Ally Partners (Parent Organisation)"]
    Entity["AP Care Health Technologies Ltd (Proposed Operating Entity — DEC-001)"]
    Product["AP Care (Digital Healthcare Coordination Platform)"]
    Phase1["Phase 1: Campus Programmes (Tagline: Coordinated Campus Healthcare)"]
    Phase2["Future Phases: Wellness, Infectious Disease & Occupational Programmes (DEC-010)"]
    Labs["Independent Partner Laboratories (MLSCN-Verified, Own Clinical Brands)"]
    Inst["Partner Tertiary Institutions (Own Institutional Identities)"]

    Parent --> Entity
    Entity --> Product
    Product --> Phase1
    Product --> Phase2
    Product -. "Coordinates — Does Not Own" .-> Labs
    Product -. "Serves as Multi-Tenant Platform" .-> Inst
```

### Brand Boundary Rule
Partner laboratories and tertiary institutions retain their own identities. AP Care must **never** visually masquerade as a government agency, law-enforcement portal (e.g., NDLEA / Federal Ministry of Education), an owned laboratory chain, or the university's disciplinary arm. Co-branding inside tenant portals uses restrained institutional metadata (verified institution name and approved logo uploaded by the tenant, never fabricated).

---

## 3. Positioning & Core Promise

| Dimension | Definition | Status |
|---|---|---|
| **Category** | Multi-tenant digital healthcare coordination platform | `VERIFIED` (`SRC-001`) |
| **Target Users** | Tertiary students, institution administrators/health leads, independent MLSCN-verified partner labs, internal ops, QA/audit teams | `VERIFIED` (`SRC-001`) |
| **Core Promise** | *Calm, private, verifiable coordination for campus health screening — protecting student dignity, partner lab independence, and institutional integrity.* | `PROPOSED` |
| **Differentiator** | Built specifically for Nigerian multi-tenant institutional workflows with strict clinical separation, confirmatory testing pathways, aggregate-by-default privacy, and zero outcome-linked incentives. | `VERIFIED` (`SRC-001`) |
| **What We Are NOT** | Not a laboratory, specimen collector, diagnostic authority, disciplinary trigger, or government portal. | `VERIFIED` (`SRC-001`) |

---

## 4. Tagline Evaluation (`DEC-010`)

| Option | Wording | Assessment | Recommendation |
|---|---|---|---|
| **Current Supplied** | `Coordinated Campus Healthcare` | Accurate, dignified, non-punitive, and ideal for Phase 1 Nigerian tertiary launch (`SRC-002`). | **Keep for Phase 1** (`PROPOSED` pending `DEC-001`/`DEC-010`). |
| **Expansion Option A** | `Coordinated Health Screening & Care` | Broadens beyond campuses while keeping coordination central. | Consider for Phase 2+ marketing once non-campus programmes launch. |
| **Expansion Option B** | `Trusted Healthcare Coordination` | Institutional, neutral, suited to enterprise/occupational procurement. | Evaluate alongside brand-name decision (`DEC-001`). |

---

## 5. Audience Needs & Perception Goals

| Audience | Primary Concern | Emotional State on Arrival | How the Brand Must Feel |
|---|---|---|---|
| **Students** | Privacy, stigma, cost fairness, fear of unfair expulsion, confusion over steps | Anxious, cautious, mobile-first, data-cost conscious | Calm, respectful, transparent, step-by-step, protective |
| **Partner Laboratory Staff** | Workflow speed, chain-of-custody clarity, clinical autonomy, accurate handoffs | Focused, busy, clinical, error-averse | Crisp, dependable, non-intrusive, professionally deferential |
| **University Administrators** | Institutional credibility, student welfare, aggregate visibility, audit readiness | Accountable, risk-sensitive, time-constrained | Authoritative, composed, privacy-responsible, evidence-led |
| **AP Care Operations** | Multi-tenant accuracy, payment reconciliation, SLA visibility, exception handling | Analytical, fast-moving, coordination-focused | Structured, calm under load, unambiguous |
| **Quality & Audit Reviewers** | Evidence traceability, non-repudiation, regulatory compliance, impartiality | Skeptical, methodical, forensic | Neutral, transparent, factual, completely unembellished |

---

## 6. Brand Personality

1. **Composed, Never Alarmist** — Healthcare coordination demands steadiness. Visuals and language lower anxiety instead of amplifying urgency.
2. **Dignified, Never Punitive** — Screening exists to support student health and institutional care pathways, never to police or shame.
3. **Precise, Never Bureaucratic** — Labels, statuses, receipts, and clinical disclaimers are exact and plain-spoken rather than dense legalese.
4. **Independent, Never Presumptuous** — AP Care coordinates; partner laboratories test and validate; institutions govern; qualified clinicians diagnose.
5. **Modern & Grounded** — Tailored to Nigerian institutional realities (reliability, bandwidth sensitivity, clear typography) without gimmicky startup hype.

---

## 7. Voice & Tone Principles

### 7.1 Always / Never Rules

| Always Say / Do | Never Say / Do |
|---|---|
| Describe a preliminary positive immunoassay as **"Presumptive positive — confirmatory testing required"** | Never label a screening result as "Drug user", "Confirmed addict", "Failed test", or "Definitive positive" |
| Credit the partner laboratory for testing, validation, and release | Never imply AP Care conducted the test, collected the specimen, or diagnosed a condition |
| State **"Aggregate data only"** and note small-group suppression thresholds | Never promise automatic disciplinary action, admission denial, or expulsion workflows |
| Present transparent fees configured per institution/programme | Never reference historic AE-FUNAI prices (e.g., `₦30,000`) or `30/70` splits as platform defaults |
| Cite verified accreditation or authorisation only when documented | Never claim NDLEA or Federal Ministry of Education endorsement, partnership, or portal integration |
| State clearly when previewing mock data (`SYNTHETIC DEMO DATA`) | Never display fabricated test counts, fake university seals, or dummy positive rates as real metrics |
| Explain next steps, appeals, and support contacts clearly | Never use fear-based, law-enforcement, or shaming language |

### 7.2 Tone Calibration by Workspace & Moment

| Moment | Tone | Example Copy |
|---|---|---|
| **Student Onboarding & Consent** | Warm, plain-language, reassuring | *"Your screening is performed by an independent, licensed partner laboratory. AP Care helps you book, pay securely, and receive your status privately."* |
| **Student Result: Negative** | Clear, calm, factual | *"Screening status: Negative (Released by [Partner Lab Name] on [Date]). No further action is required for this programme cycle."* |
| **Student Result: Presumptive Positive** | Supportive, non-diagnostic, structured | *"Screening status: Presumptive positive. This is a preliminary screen, not a final diagnosis. You are eligible for independent confirmatory testing (e.g., GC-MS / LC-MS/MS). Review your next steps or contact student support."* |
| **Lab Workbench Validation Alert** | Direct, clinical, unambiguous | *"Confirm release authority: releasing this result records your professional credential, timestamp, and immutable audit entry."* |
| **University Dashboard Suppression Notice** | Neutral, privacy-first | *"Groups fewer than [k] students are suppressed to protect individual privacy. Counts reflect verified programme records as of [timestamp]."* |
| **System Error / Network Failure** | Honest, actionable, calm | *"We couldn't confirm your payment status yet. Your funds have not been charged twice. Check payment history or retry in a moment."* |

---

## 8. Strategic Brand Non-Negotiables Checklist

Before approving any public page, pitch deck, UI copy, email, SMS, or WhatsApp template, confirm:
- [ ] Coordination-only role boundary is stated clearly without implying lab ownership or diagnostic authority.
- [ ] No NDLEA, Federal Ministry of Education, NUC, NBTE, NCCE, or MLSCN endorsement is implied without written authorisation.
- [ ] No punitive, stigmatising, or automatic-sanction messaging appears.
- [ ] Working-name caveat (`DEC-001`) is observed for external legal/commercial commitments.
- [ ] Accessible visual styling follows [`BRAND_GUIDELINES.md`](BRAND_GUIDELINES.md) and [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md).

---

## 9. Open Decisions & Next Actions

| Decision ID | Topic | Owner | Status |
|---|---|---|---|
| `DEC-001` | Complete formal CAC & Nigerian Trademarks Registry clearance for **`AP Care`** (`AP Care Health Technologies Limited`) | Founder + Legal Counsel | `PROPOSED` |
| `DEC-008` | Approve `PROPOSED` WCAG 2.2 AA accessible UI colour extensions (`#1D6F77`, `#5E5399`) | Founder / Design Lead | `PROPOSED` |
| `DEC-010` | Confirm whether `Coordinated Campus Healthcare` remains Phase 1-only or evolves for Phase 2+ | Founder / Brand Lead | `PROPOSED` |
