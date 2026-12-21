# Ally Care — Payment Architecture & Gateway Evaluation

| Field | Value |
|---|---|
| **Document ID** | `DAT-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Platform Architecture Lead |
| **Source References** | `SRC-001` (Sections 3, 9, 12–14, 16); gateway fee benchmarks in [`../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md) |
| **Dependencies** | [`../02-business-strategy/REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md), [`INTEGRATION_STRATEGY.md`](INTEGRATION_STRATEGY.md), [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md), [`FINANCIAL_RECONCILIATION.md`](FINANCIAL_RECONCILIATION.md) |

---

## 1. Non-Negotiable Payment Architecture Rules

1. **Browser Redirect Is NOT Proof of Payment (`FR-042`, `WNT-005`):** A student landing back on `/student/payments/return?reference=...&status=success` leaves the invoice in `verification_pending`. Settlement requires **cryptographically signed PSP webhook verification** and/or **server-to-server (S2S) status query** against the gateway API.
2. **Zero Raw Cardholder Data (`NFR-017`, `WNT-005`):** All card/transfer/USSD interactions happen on the licensed PSP's **hosted checkout page** or via **dedicated virtual accounts**. Ally Care APIs reject any payload containing PAN, CVV, PIN, or expiry fields (`ERR_CARD_DATA_REJECTED`) — keeping Ally Care at minimal PCI DSS scope (`SAQ-A` posture — verify with acquirer).
3. **Server-Calculated Amounts Only (`FR-041`):** Clients submit `programmeVersionId` / `invoiceId` only. Pricing is computed server-side in integer **kobo (`BIGINT`)** from the effective-dated `fee_schedules` snapshot. Zero client-supplied totals are accepted.
4. **No Hardcoded Defaults or Outcome-Linked Fees (`FR-040`, `WNT-002`, `WNT-003`):** Zero hardcoded historic AE-FUNAI fees (`₦30,000`) or `30/70` splits exist in code, migrations, or seed configs. Fees never depend on positive, negative, inconclusive, or confirmatory results.
5. **No Premature Vendor Lock-In:** All PSPs plug into the vendor-neutral `PaymentPort` interface ([`INTEGRATION_STRATEGY.md`](INTEGRATION_STRATEGY.md)). Live gateway selection remains an **`OPEN DECISION`** pending commercial quotes and Pilot #1 institution requirements (e.g., whether TSA/Remita RRR is mandated).

---

## 2. End-to-End Verified Payment Sequence

```mermaid
sequenceDiagram
    autonumber
    actor S as Student (STU)
    participant WEB as Student Portal
    participant API as Ally Care API
    participant DB as PostgreSQL (Tx + Ledger)
    participant PSP as Licensed Nigerian PSP
    participant W as Async Worker / Recon

    S->>WEB: Click "Proceed to Payment"
    WEB->>API: POST /api/v1/student/invoices (Idempotency-Key)
    API->>DB: Verify eligibility=eligible & authorisation=recorded
    API->>DB: Pin invoice to active fee_schedule_id (integer kobo)
    WEB->>API: POST /api/v1/student/payments/initiate (Idempotency-Key)
    API->>DB: Insert payment_transactions (status=initiated)
    API->>PSP: Create Hosted Checkout Session (kobo, ref, NO card/PHI)
    PSP-->>API: hostedCheckoutUrl + providerReference
    API-->>WEB: Return checkout URL
    WEB->>PSP: Redirect Student to PSP Hosted Page
    S->>PSP: Completes Card / Transfer / Virtual Account / USSD
    PSP-->>WEB: Browser Redirect Back ("Verifying payment...")
    Note over WEB,API: Browser redirect NEVER marks invoice PAID!

    par Primary Verification: Signed Webhook
        PSP->>API: POST /api/v1/webhooks/payments/{provider}
        API->>API: Read raw bytes -> Verify HMAC-SHA512 / signature (constant-time)
        API->>API: Check replay timestamp window (if provided)
        API->>DB: INSERT webhook_events ON CONFLICT DO NOTHING
        alt First Delivery
            API->>DB: ACID Tx: Match expected kobo -> Mark verified_paid +<br/>Post Balanced Double-Entry Journal + Enqueue Outbox
            API-->>PSP: HTTP 200 OK
        else Duplicate / Replay Delivery
            API-->>PSP: HTTP 200 OK (No-Op; ZERO double credit!)
        end
    and Fallback Verification: S2S Status Poll
        W->>PSP: GET /transaction/verify/{providerReference}
        PSP-->>W: Verified status + exact amount + gateway fee + VAT
        W->>DB: Same idempotent UNIQUE(source_event) posting guard
    end

    DB-->>W: Outbox -> Send Privacy-Safe Receipt Alert (Email/SMS/In-App)
    WEB->>API: GET /api/v1/student/payments/{txnId}/status
    API-->>WEB: status=verified_paid -> Booking Slot Picker Unlocked
```

### 2.1 Webhook Security & Replay Defence Controls
- **Constant-Time Signature Verification:** Compare computed HMAC digest (e.g., `HMAC-SHA512` over raw exact request body bytes with KMS-managed webhook secret for Paystack/Monnify; configured verification hash header for Flutterwave; gateway-specific signing check for Remita) using `timingSafeEqual` to prevent timing attacks. Invalid signatures persist a redacted `webhook_events` row (`signature_valid = false`), fire a security alert, and return `HTTP 401`.
- **Replay Window & Deduplication:** Enforce provider timestamp tolerance (where signed timestamps exist) **plus** permanent database deduplication via `UNIQUE (provider_code, provider_event_id)` in `webhook_events` and `UNIQUE (tenant_id, source_event_type, source_event_id)` in `ledger_journals`.
- **Exact Amount & Currency Match:** Before marking `verified_paid`, verify `gateway_amount_kobo == invoice.total_due_kobo` and `gateway_currency == invoice.currency_code`. Any mismatch halts automatic unlock, holds funds in `payment_mismatch` exception queue (`DAT-009`), and alerts Finance (`OPS_FIN`) immediately!
- **Webhook Source Allowlisting (Defence-in-Depth):** Optional egress/ingress IP allowlist documented from official vendor lists **in addition to** (never replacing!) cryptographic signature verification.

---

## 3. Verified Nigerian Payment Gateway Comparison Matrix

*Baseline published local-transaction fee benchmarks from project research (`FIN-002`). Always verify current live commercial terms, settlement timing, payout/transfer tariffs, subaccount fees, and **7.5% VAT on gateway fees** directly in writing before signing.*

| Gateway | Local Fee Benchmark | Local Fee Cap | VAT on Gateway Fee | Transfer / Settlement / Key Feature Notes | Institutional Fit Notes (`PROPOSED`) |
|---|---|---|---|---|---|
| **Paystack** | **`1.5% + ₦100`** *(₦100 waived for transactions `< ₦2,500`)* | **`₦2,000`** *(base fee)* | **`+ 7.5% VAT`** on fee | Confirm current NIBSS payout/subaccount fees; strong developer docs, webhooks (`HMAC-SHA512`), reliable checkout & virtual accounts | Strong primary candidate for fast pilot DX & private/state university student checkouts |
| **Monnify** | **`1.5%`** *(no `+ ₦100` fixed component)* | **`₦2,000`** *(excl. VAT)* | **`+ 7.5% VAT`** on fee | **Reserved Virtual Accounts** (unique transfer account per student/invoice) + **same-day settlement** options *(confirm contract terms)* | Very strong cost efficiency for bank-transfer-heavy student cohorts & fast campus reconciliation |
| **Flutterwave** | **`2.0%`** | **No advertised cap** *(verify negotiated cap directly with provider!)* | **`+ 7.5% VAT`** on fee | Multi-channel local & cross-border options; confirm current local cap/payout tariffs | Viable secondary/failover adapter candidate depending on negotiated enterprise cap |
| **Remita** | **Custom quote** *(institutional/collection pricing)* | Custom per agreement | **`+ 7.5% VAT`** on fee *(confirm statutory exemptions)* | Institutional **RRR generation** & **Treasury Single Account (TSA)** public-sector collection compatibility | Key candidate where **federal / public tertiary institutions** mandate TSA or Remita RRR rails |

> **Important Cap + VAT Interaction Check:** Confirm on the selected vendor's live invoice whether the **`₦2,000` cap** applies **before** VAT (`₦2,000 + ₦150 = ₦2,150` total deduction) vs. inclusive. Ledger stores `gateway_fee_kobo` (base fee) and `gateway_vat_kobo` (7.5% VAT on fee) as **separate components** so accounting remains exact.

---

## 4. Vendor-Neutral Evaluation Criteria (`OPEN DECISION`)

Select Pilot #1's active adapter (and optional failover adapter) by scoring verified vendor quotes against these weighted criteria — **no vendor is pre-locked**:

1. **Institutional Mandate Compatibility:** Does the Pilot #1 institution require **TSA / Remita RRR** or permit standard commercial PSP collection?
2. **Effective Total Cost per Transaction:** Compare `base fee + 7.5% VAT + payout/transfer fees + chargeback fees` at the institution's *actual* contracted `GROSS_AMOUNT` (not a generic guess).
3. **Bank-Transfer & Reserved Virtual Account Reliability:** Crucial for Nigerian students who prefer instant mobile-banking transfers over debit cards.
4. **Settlement Speed & Statement Exports:** Same-day vs T+1/T+2 settlement; API/CSV statement richness supporting automated 3-way reconciliation ([`FINANCIAL_RECONCILIATION.md`](FINANCIAL_RECONCILIATION.md)).
5. **Webhook & Signature Maturity:** Signed HMAC webhooks, explicit unique `event_id`, S2S verify endpoint, partial/full refund API support, and sandbox parity.
6. **KYC, SLA & Dispute Support:** Onboarding turnaround time (post-`DEC-001` CAC registration!), Nigerian support responsiveness during matriculation peaks, and chargeback documentation workflow.
7. **Contract Exit & Portability:** Zero exclusivity lock-in; clean token-free data export; swapping adapters requires config change + contract test pass, zero domain rewrite.

---

## 5. Multi-Payer & Non-Card Funding Pathways

Ally Care supports three institutional funding flows cleanly through the same `invoices` + `ledger_journals` pipeline:

| Pathway | Mechanism | Booking Unlock Condition |
|---|---|---|
| **Individual Student Self-Pay** | Hosted PSP checkout / Reserved Virtual Account | `verified_paid` via signed webhook or S2S verify |
| **Institution / Sponsor Bulk Invoice** | Institution/sponsor pays cohort batch offline (bank/TSA); Ops Finance posts verified bank receipt under dual control | Batch receipt verified & allocated to student invoices |
| **Authorised Hardship Waiver / Subsidy** | Authorised institution signatory records waiver (`waiver_amount_kobo = gross_amount_kobo`, mandatory `waiver_funding_source`) | Dual-approved `waived` invoice (`total_due_kobo = 0`) — indistinguishable at Lab check-in desk to protect student dignity! |

---

## 6. Cross-References

- Double-entry ledger schema & worked synthetic math: [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md)
- 3-way reconciliation & exception queues: [`FINANCIAL_RECONCILIATION.md`](FINANCIAL_RECONCILIATION.md)
- Internal financial controls & ring-fencing: [`../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Revenue component taxonomy: [`../02-business-strategy/REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md)
