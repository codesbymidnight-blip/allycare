import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure M09 Financial Integrity & Double-Entry Domain Rules (DAT-007, DAT-008, DAT-009, Rule 11).
 * ZERO NestJS, Fastify, Drizzle, Redis, HTTP, or `m08-results` imports allowed.
 *
 * Non-negotiable guardrails enforced here:
 * - Zero raw cardholder data (PAN/CVV/PIN/expiry).
 * - Zero client-supplied monetary overrides.
 * - Zero outcome-linked pricing fields.
 * - Exact integer BigInt kobo arithmetic (`10,000 bps` invariant, 0 kobo variance).
 */
export const SANDBOX_PSP_PROVIDERS = [
  "sandbox_paystack",
  "sandbox_monnify",
  "sandbox_flutterwave",
  "sandbox_remita"
] as const;
export type SandboxPspProvider = (typeof SANDBOX_PSP_PROVIDERS)[number];

export const ROUNDING_RECIPIENTS = ["ALLY_CARE_FEE", "INSTITUTION_ALLOCATION"] as const;
export type RoundingRecipient = (typeof ROUNDING_RECIPIENTS)[number];

const PROHIBITED_CARD_KEYS = new Set([
  "pan",
  "cardnumber",
  "card_number",
  "cvv",
  "cvc",
  "cvv2",
  "pin",
  "cardpin",
  "cardexpiry",
  "card_expiry",
  "expirymonth",
  "expiry_month",
  "expiryyear",
  "expiry_year"
]);

const PROHIBITED_AMOUNT_OVERRIDE_KEYS = new Set([
  "amount",
  "amountkobo",
  "amount_kobo",
  "grossamount",
  "grossamountkobo",
  "gross_amount_kobo",
  "totaldue",
  "totalduekobo",
  "total_due_kobo",
  "price",
  "pricekobo"
]);

const PROHIBITED_OUTCOME_PRICING_KEYS = new Set([
  "outcome",
  "outcomecode",
  "outcome_code",
  "positivefee",
  "positive_fee",
  "negativefee",
  "negative_fee",
  "confirmatorybonus",
  "confirmatory_bonus",
  "resultcondition",
  "result_condition",
  "presumptivefee",
  "presumptive_fee"
]);

function normalizeKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z0-9_]/g, "");
}

function collectKeysRecursive(input: unknown, out: Set<string>, depth = 0): void {
  if (depth > 6 || input === null || typeof input !== "object") return;
  if (Array.isArray(input)) {
    for (const item of input) collectKeysRecursive(item, out, depth + 1);
    return;
  }
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    out.add(normalizeKey(k));
    collectKeysRecursive(v, out, depth + 1);
  }
}

export function findProhibitedCardField(input: unknown): string | null {
  const keys = new Set<string>();
  collectKeysRecursive(input, keys);
  for (const key of keys) {
    if (PROHIBITED_CARD_KEYS.has(key)) return key;
  }
  return null;
}

export function findClientAmountOverrideField(input: unknown): string | null {
  const keys = new Set<string>();
  collectKeysRecursive(input, keys);
  for (const key of keys) {
    if (PROHIBITED_AMOUNT_OVERRIDE_KEYS.has(key)) return key;
  }
  return null;
}

export function findOutcomePricingField(input: unknown): string | null {
  const keys = new Set<string>();
  collectKeysRecursive(input, keys);
  for (const key of keys) {
    if (PROHIBITED_OUTCOME_PRICING_KEYS.has(key)) return key;
  }
  return null;
}

export interface FeeSplitSharesKobo {
  readonly labKobo: bigint;
  readonly institutionKobo: bigint;
  readonly allyCareKobo: bigint;
  readonly taxKobo: bigint;
}

export function computeSplitKobo(input: {
  readonly grossKobo: bigint;
  readonly labShareBps: number;
  readonly institutionShareBps: number;
  readonly allyCareShareBps: number;
  readonly taxShareBps: number;
  readonly roundingRecipient: RoundingRecipient;
}): { readonly ok: true; readonly shares: FeeSplitSharesKobo } | { readonly ok: false; readonly message: string } {
  if (input.grossKobo <= 0n) {
    return { ok: false, message: "grossKobo must be greater than zero." };
  }
  const totalBps =
    input.labShareBps + input.institutionShareBps + input.allyCareShareBps + input.taxShareBps;
  if (
    input.labShareBps < 0 ||
    input.institutionShareBps < 0 ||
    input.allyCareShareBps < 0 ||
    input.taxShareBps < 0 ||
    totalBps !== 10_000
  ) {
    return {
      ok: false,
      message: `Basis-point fee splits must be non-negative and sum strictly to 10000 (got ${totalBps}).`
    };
  }

  const labKobo = (input.grossKobo * BigInt(input.labShareBps)) / 10_000n;
  let institutionKobo = (input.grossKobo * BigInt(input.institutionShareBps)) / 10_000n;
  let allyCareKobo = (input.grossKobo * BigInt(input.allyCareShareBps)) / 10_000n;
  const taxKobo = (input.grossKobo * BigInt(input.taxShareBps)) / 10_000n;

  const remainder = input.grossKobo - (labKobo + institutionKobo + allyCareKobo + taxKobo);
  if (input.roundingRecipient === "INSTITUTION_ALLOCATION") {
    institutionKobo += remainder;
  } else {
    allyCareKobo += remainder;
  }

  if (labKobo + institutionKobo + allyCareKobo + taxKobo !== input.grossKobo) {
    return { ok: false, message: "Split remainder invariant check failed." };
  }

  return { ok: true, shares: { labKobo, institutionKobo, allyCareKobo, taxKobo } };
}

/**
 * Computes proportional reversal split for a partial or full refund summing
 * strictly to `refundKobo` (0 kobo variance).
 */
export function computeProportionalRefundSplitKobo(input: {
  readonly originalShares: FeeSplitSharesKobo;
  readonly grossKobo: bigint;
  readonly refundKobo: bigint;
  readonly roundingRecipient: RoundingRecipient;
}): FeeSplitSharesKobo {
  if (input.refundKobo <= 0n || input.refundKobo > input.grossKobo) {
    throw new Error("refundKobo must be > 0 and <= grossKobo.");
  }
  if (input.refundKobo === input.grossKobo) {
    return { ...input.originalShares };
  }
  const labKobo = (input.originalShares.labKobo * input.refundKobo) / input.grossKobo;
  let institutionKobo = (input.originalShares.institutionKobo * input.refundKobo) / input.grossKobo;
  let allyCareKobo = (input.originalShares.allyCareKobo * input.refundKobo) / input.grossKobo;
  const taxKobo = (input.originalShares.taxKobo * input.refundKobo) / input.grossKobo;

  const remainder = input.refundKobo - (labKobo + institutionKobo + allyCareKobo + taxKobo);
  if (input.roundingRecipient === "INSTITUTION_ALLOCATION") {
    institutionKobo += remainder;
  } else {
    allyCareKobo += remainder;
  }

  return { labKobo, institutionKobo, allyCareKobo, taxKobo };
}

export function signHmacSha512Hex(rawBody: Buffer, secret: string): string {
  return createHmac("sha512", secret).update(rawBody).digest("hex");
}

export function verifyHmacSha512Signature(
  rawBody: Buffer,
  signatureHex: string | undefined,
  secret: string
): boolean {
  if (!signatureHex || !/^[0-9a-fA-F]{128}$/.test(signatureHex.trim())) {
    return false;
  }
  const expected = Buffer.from(signHmacSha512Hex(rawBody, secret), "hex");
  const received = Buffer.from(signatureHex.trim(), "hex");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}
