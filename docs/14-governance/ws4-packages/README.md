# AP Care — External `WS-4` Founder Prep Pack (`docs/14-governance/ws4-packages/`)

> **DRAFT ENGAGEMENT PACKAGE — NOT LEGAL ADVICE, CLINICAL PROTOCOL, OR REGULATORY APPROVAL.**  
> These documents prepare external reviews required to clear **Gate B**. Nothing in this folder constitutes legal sign-off, regulatory clearance, clinical protocol approval, penetration-test certification, or executed institutional agreement. **Gate B remains `NO-GO (BLOCKED)` until real external sign-off references are issued.**

| Field | Value |
|---|---|
| **Document ID** | `WS4-INDEX-001` |
| **Phase** | Phase 12 — Option B (`RDM-007` §3.5) |
| **Parent Organisation** | Ally Partners |
| **Working Product Name** | **AP Care** *(never abbreviate to standalone `APC` — pending `DEC-001` CAC/TM clearance)* |
| **Master Gate B Dossier** | [`../../../GATE_B_READINESS_DOSSIER.md`](../../../GATE_B_READINESS_DOSSIER.md) |
| **Open Decisions Source** | [`../OPEN_DECISIONS.md`](../OPEN_DECISIONS.md) |

---

## 1. Package Inventory & Exact Mapping to `gate-b-preflight.mjs`

| # | Package | Decision IDs | Recipient Specialist | Maps to Gate B Preflight Env Var | Status |
|---|---|---|---|---|---|
| 01 | [`01_CAC_AND_TRADEMARK_COUNSEL_BRIEF.md`](01_CAC_AND_TRADEMARK_COUNSEL_BRIEF.md) | `DEC-001`, `DEC-009` | Nigerian Corporate & IP Counsel | `GATE_B_LEGAL_SIGNOFF_REF` *(part)* | `READY TO DISPATCH` |
| 02 | [`02_NDPA_2023_DPCO_AND_DPIA_PACKAGE.md`](02_NDPA_2023_DPCO_AND_DPIA_PACKAGE.md) | `DEC-017`, `DEC-018`, `DEC-019`, `DEC-022` | Licensed Nigerian DPCO / Privacy Counsel | `GATE_B_LEGAL_SIGNOFF_REF` *(part)* | `READY TO DISPATCH` |
| 03 | [`03_CLINICAL_AND_MLSCN_GOVERNANCE_PACK.md`](03_CLINICAL_AND_MLSCN_GOVERNANCE_PACK.md) | `DEC-021` | Independent Medical / Clinical & MLSCN Adviser | `GATE_B_CLINICAL_SIGNOFF_REF` | `READY TO DISPATCH` |
| 04 | [`04_PILOT_INSTITUTION_MSA_TERM_SHEET.md`](04_PILOT_INSTITUTION_MSA_TERM_SHEET.md) | `DEC-016` | Pilot Tertiary Institution Leadership & Legal | `GATE_B_PILOT_MSA_REF` | `READY TO DISPATCH` |
| 05 | [`05_EXTERNAL_PENTEST_RFP.md`](05_EXTERNAL_PENTEST_RFP.md) | `DEC-024` | Independent External Penetration-Test Firm | `GATE_B_PENTEST_REPORT_REF` | `READY TO DISPATCH` |
| 06 | [`06_PSP_AND_DND_VENDOR_SCORECARD.md`](06_PSP_AND_DND_VENDOR_SCORECARD.md) | `DEC-014`, `DEC-023` | Founder / Finance / Ops Procurement | Commercial readiness *(supports Gate B)* | `READY TO DISPATCH` |

---

## 2. Founder Dispatch Checklist

1. **Do NOT share real student data** with any external reviewer — use synthetic staging (`APP_ENV=staging`) and `.invalid` test accounts only.
2. Dispatch Packages **01, 02, 03, and 04** in parallel first (corporate/legal/clinical/MOU lead times are typically longest).
3. Deploy the synthetic cloud staging stack using [`../../../infra/cloud/STAGING_DEPLOY_RUNBOOK.md`](../../../infra/cloud/STAGING_DEPLOY_RUNBOOK.md) before dispatching Package **05** (external penetration test).
4. Record returned signed reference IDs only **after** receiving authentic executed PDFs/memos — never invent placeholder sign-off IDs to bypass `infra/scripts/gate-b-preflight.mjs --mode=require-gate-b`.
5. Complete human assistive-tech verification using [`../../10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md`](../../10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md) (`PENDING HUMAN EXECUTION`).
