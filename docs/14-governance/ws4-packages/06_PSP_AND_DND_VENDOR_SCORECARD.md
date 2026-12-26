# WS-4 Package 06 — PSP, DND SMS & Transactional Email Vendor Scorecard (`DEC-014`, `DEC-023`)

> **DRAFT ENGAGEMENT PACKAGE — NOT LEGAL ADVICE, CLINICAL PROTOCOL, OR REGULATORY APPROVAL.**  
> Vendor-neutral procurement evaluation templates for Nigerian payment processors and privacy-safe messaging providers. **Zero vendor pricing is invented or locked here** — request written quotes and execute NDPA 2023 DPAs prior to selecting live vendors.

| Field | Value |
|---|---|
| **Document ID** | `WS4-PKG-006` |
| **Decisions Covered** | `DEC-014` (Primary & Backup PSP), `DEC-023` (DND SMS & Transactional Email) |
| **Architecture Reference** | [`../../08-data-and-integrations/PAYMENT_ARCHITECTURE.md`](../../08-data-and-integrations/PAYMENT_ARCHITECTURE.md) |
| **Status** | `READY FOR PROCUREMENT QUOTES (NO VENDOR LOCKED)` |

---

## 1. Nigerian Payment Service Provider (PSP) Evaluation Matrix (`DEC-014`)

*All PSPs integrate behind AP Care's vendor-neutral hosted-checkout adapter (zero raw PAN/CVV ever touches AP Care servers; HMAC webhook + S2S verification mandatory).*

| Criterion | Paystack | Monnify | Flutterwave | Remita *(TSA Check)* |
|---|---|---|---|---|
| **Pilot Institution TSA / Remita Mandate?** | `[Check w/ Bursary]` | `[Check w/ Bursary]` | `[Check w/ Bursary]` | `[Check w/ Bursary]` |
| **Hosted Checkout (No Card Data on AP Care)** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **Signed Webhook HMAC + S2S Verify API** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **Partial & Full Refund API (Idempotent)** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **Transaction Fee & Cap (NGN)** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **Settlement Cycle (`T+N`) & Sub-Account Support** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **KYB / Live Onboarding Lead Time** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **NDPA 2023 DPA Available & Signed** | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` |

**Pre-Launch Live Verification Requirement:** Once chosen and KYB cleared, run one controlled internal `NGN 100` payment + full refund reconciled to **`0 kobo` net variance** before opening student checkout.

---

## 2. DND-Verified Nigerian SMS Vendor Scorecard (`DEC-023`)

*Reminder: SMS alerts are strictly privacy-safe notifications only — **zero clinical outcomes, analytes, or auth tokens**. Keep Sender ID `<= 11` chars (`AP Care` = 7 chars, pending `DEC-001`).*

| Criterion | Termii | Africa's Talking | Infobip |
|---|---|---|---|
| **DND-Route Delivery Support (MTN/Airtel/Glo/9mobile)** | `[Verify]` | `[Verify]` | `[Verify]` |
| **Sender ID Registration Lead Time & Fee** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **Per-SMS Rate (NGN, DND Route)** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **Delivery Receipt (DLR) Webhook** | `[Verify]` | `[Verify]` | `[Verify]` |
| **NDPA 2023 DPA & Data Retention Policy** | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` |

---

## 3. Transactional Email Vendor Scorecard (`DEC-023`)

| Criterion | Resend | Postmark | AWS SES | ZeptoMail |
|---|---|---|---|---|
| **SPF / DKIM / DMARC Support** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **Bounce / Complaint Webhook (DLQ Feed)** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **Pricing per 10k / 50k Emails** | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` | `[QUOTE REQUIRED]` |
| **Data Region Alignment (`DEC-017`)** | `[Verify]` | `[Verify]` | `[Verify]` | `[Verify]` |
| **NDPA 2023 DPA Available** | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` | `[ ] Yes / [ ] No` |

---

## 4. Procurement Decision Record *(Leave Blank Until Quotes & DPAs Returned)*

- **Selected Primary / Backup PSP:** `[TBD]` · **Date:** `[YYYY-MM-DD]`
- **Selected SMS Vendor:** `[TBD]` · **Selected Email Vendor:** `[TBD]`
- **Approved By (Founder & Finance):** `____________________`
