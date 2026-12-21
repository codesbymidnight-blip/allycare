# Competitor & Market Research Reference Archive

| Field | Value |
|---|---|
| **Document ID** | `REF-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Market Research & Strategy Lead |
| **Source References** | `EXT-001`–`EXT-029` |
| **Dependencies** | [`RESEARCH_SOURCE_REGISTER.md`](../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) |

---

## 1. Purpose

This folder (`references/competitor-research/`) serves as the structured holding archive for future primary evidence snapshots (public landing-page captures, pricing-sheet exports where publicly listed, press-release PDFs, regulatory circulars, and formal IP-counsel clearance summaries) supporting Ally Care's market research documentation in [`docs/01-market-research/`](../../docs/01-market-research/).

**Current Archive State:** No scraped HTML dumps, third-party copyrighted PDFs, or unverified screenshots have been stored here during initial project establishment. All synthesised findings live strictly in the canonical Markdown documents linked below.

---

## 2. Canonical Market Research Documents

| Doc ID | Document | Summary |
|---|---|---|
| `MKT-001` | [`COMPETITIVE_LANDSCAPE.md`](../../docs/01-market-research/COMPETITIVE_LANDSCAPE.md) | 12 detailed competitor profiles (all 17 required fields) + global TPA benchmarks (`Quest`, `DISA`). |
| `MKT-002` | [`COMPETITOR_FEATURE_MATRIX.md`](../../docs/01-market-research/COMPETITOR_FEATURE_MATRIX.md) | Capability matrix across operating rules, 5 workspaces, 12 domain modules, and Nigerian localisation. |
| `MKT-003` | [`MARKET_OPPORTUNITY.md`](../../docs/01-market-research/MARKET_OPPORTUNITY.md) | Nigerian tertiary scale (`NUC`, `NBTE`, `NCCE`), July 2025 NDLEA/FME policy context, stakeholder reactions, and pilot checklist. |
| `MKT-004` | [`PRODUCT_DIFFERENTIATION.md`](../../docs/01-market-research/PRODUCT_DIFFERENTIATION.md) | Six defensible differentiation pillars, anti-scope boundaries, and brand-level positioning. |
| `MKT-005` | [`NAME_AND_TRADEMARK_RISK.md`](../../docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) | Critical `ALLYCare` / `ALLY Healthcare` (BAS Group) conflict assessment across 7 angles (`DEC-001` = `BLOCKED`). |
| `MKT-006` | [`RESEARCH_SOURCE_REGISTER.md`](../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) | Master external evidence register (`EXT-001`–`EXT-029`) with verified domains, access dates, and data limitations. |

---

## 3. Recommended Subfolder Convention (When Adding Future Primary Snapshots)

When conducting follow-up competitive reviews or live counsel searches, organise archived public artefacts as follows:

```text
references/competitor-research/
├── README.md                          # This index (REF-001)
├── nigerian-diagnostics/              # Public snapshots: Healthtracka, MyMedicalBank, MyLabScope, MDaaS, Clafiya, SYNLAB, Afriglobal
├── nigerian-saas-and-hmo/             # Public snapshots: Helium Health, Reliance Health
├── global-higher-ed-and-tpa/          # Public snapshots: Medicat, CastleBranch, Point & Click, Quest, DISA
├── policy-and-regulators/             # Public circulars: NUC, NBTE, NCCE, NDLEA/FME announcements, MLSCN, NHIA, NDPC
└── naming-clearance/                  # Counsel reports ONLY (non-confidential summary; mark privileged items carefully)
```

*Naming format:* `YYYY-MM-DD__<ext-id>__<short-slug>.<ext>` (for example, `2027-01-15__EXT-001__healthtracka-public-catalogue-note.md`).

---

## 4. Evidence Collection & Compliance Rules

1. **Public sources only:** Never scrape behind login walls, bypass paywalls/CAPTCHAs, or misrepresent Ally Care when requesting competitor sales demos.
2. **No fabricated claims:** If pricing, SLAs, customer counts, or reviews are unavailable, record `"Not publicly disclosed"` or `"Not publicly verified in public sources reviewed"`.
3. **Never archive personal data:** Do not place student records, CVs, personal contact numbers, or live screening data in this folder.
4. **Separate legal advice from product specs:** Store formal legal/IP opinions with clear date, issuing firm, and privilege markings — and reflect executive status changes only via [`DECISION_REGISTER.md`](../../docs/14-governance/DECISION_REGISTER.md).
5. **Log every new source:** Assign the next sequential `EXT-xxx` identifier in [`RESEARCH_SOURCE_REGISTER.md`](../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) before citing it in downstream documents.
6. **Maintain history:** Do not silently overwrite dated snapshots; add a newer dated file when a competitor updates pricing or product positioning.

---

## 5. Research Review Cadence

| Trigger | Scope of Refresh | Required Output |
|---|---|---|
| **Immediate (`DEC-001`)** | Nigerian IP counsel search (CAC, Trademarks Classes 35/36/42/44, passing-off opinion) + domain registrar checks | Update `MKT-005`, `MKT-006`, and `DEC-001` |
| **Pre-Pilot Commercial Outreach** | Verify local lab partner proximity/accreditation + current campus drug-screening policy circulars | Refresh `EXT-018`–`EXT-021` notes and pilot dossier |
| **Semi-Annual Governance Review** | Re-check Nigerian competitor feature releases, pricing disclosures, and NUC/NBTE/NCCE counts | Bump minor version of affected `MKT-xxx` docs |
