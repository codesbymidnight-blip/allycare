import { describe, expect, it } from "vitest";
import {
  computeProportionalRefundSplitKobo,
  computeSplitKobo,
  findClientAmountOverrideField,
  findOutcomePricingField,
  findProhibitedCardField,
  signHmacSha512Hex,
  verifyHmacSha512Signature
} from "../src/modules/m09-finance/domain/finance.policy.js";

describe("Phase 4 pure financial domain rules (M09)", () => {
  it("computes exact BigInt kobo splits with odd-kobo remainder summing to 0 variance", () => {
    // Odd gross amount where naive division loses remainder kobo!
    const res = computeSplitKobo({
      grossKobo: 1_000_001n,
      labShareBps: 6000,
      institutionShareBps: 1850,
      allyCareShareBps: 2000,
      taxShareBps: 150,
      roundingRecipient: "ALLY_CARE_FEE"
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const { labKobo, institutionKobo, allyCareKobo, taxKobo } = res.shares;
      expect(labKobo + institutionKobo + allyCareKobo + taxKobo).toBe(1_000_001n);
    }

    // Worked synthetic example from FINANCIAL_LEDGER_DESIGN.md §4 (₦20,000 = 2,000,000 kobo)
    const worked = computeSplitKobo({
      grossKobo: 2_000_000n,
      labShareBps: 6000, // 1,200,000
      institutionShareBps: 1850, // 370,000
      allyCareShareBps: 2000, // 400,000
      taxShareBps: 150, // 30,000
      roundingRecipient: "ALLY_CARE_FEE"
    });
    expect(worked.ok).toBe(true);
    if (worked.ok) {
      expect(worked.shares).toEqual({
        labKobo: 1_200_000n,
        institutionKobo: 370_000n,
        allyCareKobo: 400_000n,
        taxKobo: 30_000n
      });
    }
  });

  it("rejects fee splits whose basis points do not sum to 10000", () => {
    const res = computeSplitKobo({
      grossKobo: 2_000_000n,
      labShareBps: 5000,
      institutionShareBps: 2000,
      allyCareShareBps: 2000,
      taxShareBps: 500,
      roundingRecipient: "ALLY_CARE_FEE"
    });
    expect(res.ok).toBe(false);
  });

  it("computes exact proportional partial refund splits summing strictly to refundKobo", () => {
    const orig = {
      labKobo: 1_200_000n,
      institutionKobo: 370_000n,
      allyCareKobo: 400_000n,
      taxKobo: 30_000n
    };
    const partial = computeProportionalRefundSplitKobo({
      originalShares: orig,
      grossKobo: 2_000_000n,
      refundKobo: 500_000n,
      roundingRecipient: "ALLY_CARE_FEE"
    });
    expect(partial).toEqual({
      labKobo: 300_000n,
      institutionKobo: 92_500n,
      allyCareKobo: 100_000n,
      taxKobo: 7_500n
    });
    expect(partial.labKobo + partial.institutionKobo + partial.allyCareKobo + partial.taxKobo).toBe(500_000n);

    // Odd refund amount still sums exactly to refundKobo
    const oddRefund = computeProportionalRefundSplitKobo({
      originalShares: orig,
      grossKobo: 2_000_000n,
      refundKobo: 333_333n,
      roundingRecipient: "INSTITUTION_ALLOCATION"
    });
    expect(
      oddRefund.labKobo + oddRefund.institutionKobo + oddRefund.allyCareKobo + oddRefund.taxKobo
    ).toBe(333_333n);
  });

  it("blocks raw card fields, client monetary overrides, and outcome-linked pricing keys", () => {
    expect(findProhibitedCardField({ invoiceId: "x", nested: { cvv: "123" } })).toBe("cvv");
    expect(findProhibitedCardField({ card_number: "4111" })).toBe("card_number");
    expect(findProhibitedCardField({ invoiceId: "x", providerCode: "sandbox_paystack" })).toBeNull();

    expect(findClientAmountOverrideField({ programmeVersionId: "x", grossAmountKobo: "100" })).toBe("grossamountkobo");
    expect(findClientAmountOverrideField({ programmeVersionId: "x" })).toBeNull();

    expect(findOutcomePricingField({ positiveFee: 5000 })).toBe("positivefee");
    expect(findOutcomePricingField({ labShareBps: 6000 })).toBeNull();
  });

  it("verifies HMAC-SHA512 webhook signatures in constant time and rejects tampering", () => {
    const secret = "synthetic_test_hmac_secret";
    const body = Buffer.from(JSON.stringify({ eventId: "evt_1", amountKobo: "2000000" }), "utf8");
    const sig = signHmacSha512Hex(body, secret);
    expect(verifyHmacSha512Signature(body, sig, secret)).toBe(true);
    expect(verifyHmacSha512Signature(Buffer.from('{"eventId":"evt_1","amountKobo":"1"}'), sig, secret)).toBe(false);
    expect(verifyHmacSha512Signature(body, "not-a-hex-sig", secret)).toBe(false);
    expect(verifyHmacSha512Signature(body, undefined, secret)).toBe(false);
  });
});
