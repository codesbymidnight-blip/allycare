import { describe, expect, it } from "vitest";
import { assertDrugScreeningPublishReady, resolveProgrammeTransition } from "../src/modules/m03-programme/domain/programme.policy.js";
import { normalizeNigerianPhone, parseRosterCsv } from "../src/modules/m04-onboarding/domain/csv-roster.policy.js";
import { evaluateBookingReadiness } from "../src/modules/m04-onboarding/domain/eligibility.policy.js";
import { evaluateLabReadiness } from "../src/modules/m05-provider/domain/provider-credential.policy.js";
import { generateSlotWindowsWat, isWithinRescheduleCutoff } from "../src/modules/m06-scheduling/domain/scheduling.policy.js";

describe("Phase 2 pure domain rules (M03, M04, M05, M06)", () => {
  it("enforces MLSCN credential verification & expiry gate (FR-022)", () => {
    const now = Date.UTC(2026, 11, 22, 0, 0, 0);
    const expired = evaluateLabReadiness({
      labStatus: "active",
      supportsPrimary: true,
      supportsConfirmatory: false,
      serviceRole: "primary",
      credentials: [
        { credentialType: "mlscn_facility_licence", verificationStatus: "verified", expiresAtUtc: new Date(now - 86_400_000) }
      ],
      nowMs: now
    });
    expect(expired.ready).toBe(false);
    if (!expired.ready) expect(expired.code).toBe("credential_expired");

    const confMissing = evaluateLabReadiness({
      labStatus: "active",
      supportsPrimary: false,
      supportsConfirmatory: true,
      serviceRole: "confirmatory",
      credentials: [
        { credentialType: "mlscn_facility_licence", verificationStatus: "verified", expiresAtUtc: new Date(now + 86_400_000) }
      ],
      nowMs: now
    });
    expect(confMissing.ready).toBe(false);

    const confReady = evaluateLabReadiness({
      labStatus: "active",
      supportsPrimary: false,
      supportsConfirmatory: true,
      serviceRole: "confirmatory",
      credentials: [
        { credentialType: "mlscn_facility_licence", verificationStatus: "verified", expiresAtUtc: new Date(now + 86_400_000) },
        { credentialType: "confirmatory_method_accreditation", verificationStatus: "verified", expiresAtUtc: new Date(now + 86_400_000) }
      ],
      nowMs: now
    });
    expect(confReady.ready).toBe(true);
  });

  it("blocks drug_screening publish without GC-MS/LC-MS/MS confirmatory lab (FR-012)", () => {
    expect(resolveProgrammeTransition("draft", "approve")).toBe("published");
    expect(resolveProgrammeTransition("published", "request_changes")).toBeNull();

    const noConf = assertDrugScreeningPublishReady({
      programmeType: "drug_screening",
      confirmatoryMethod: "gc_ms",
      activePrimaryLabIds: ["lab-1"],
      activeConfirmatoryLabIds: []
    });
    expect(noConf.ok).toBe(false);

    const badMethod = assertDrugScreeningPublishReady({
      programmeType: "drug_screening",
      confirmatoryMethod: "none_not_required",
      activePrimaryLabIds: ["lab-1"],
      activeConfirmatoryLabIds: ["lab-2"]
    });
    expect(badMethod.ok).toBe(false);

    const ok = assertDrugScreeningPublishReady({
      programmeType: "drug_screening",
      confirmatoryMethod: "lc_ms_ms",
      activePrimaryLabIds: ["lab-1"],
      activeConfirmatoryLabIds: ["lab-2"]
    });
    expect(ok.ok).toBe(true);
  });

  it("rejects CSV formula injection, detects duplicates, and normalizes Nigerian phones (FR-015)", () => {
    expect(normalizeNigerianPhone("08031234567")).toBe("+2348031234567");
    expect(normalizeNigerianPhone("2348031234567")).toBe("+2348031234567");
    expect(normalizeNigerianPhone("+2348031234567")).toBe("+2348031234567");
    expect(normalizeNigerianPhone("invalid")).toBeNull();

    const csv = [
      "institutional_ref,display_name,secondary_verifier,email,phone",
      "SYN/001,Ada Test,2004-01-01,ada@example.invalid,08031234567",
      "SYN/002,=CMD|calc!A0,2004-02-02,bad@example.invalid,08031234568",
      "SYN/001,Dup Test,2004-03-03,dup@example.invalid,08031234569"
    ].join("\n");
    const parsed = parseRosterCsv(csv);
    expect(parsed.totalRows).toBe(3);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0]?.phoneE164).toBe("+2348031234567");
    expect(parsed.errors).toHaveLength(2);
    expect(parsed.errors[0]?.message).toMatch(/formula injection/i);
    expect(parsed.errors[1]?.message).toMatch(/Duplicate/i);
  });

  it("blocks booking when ineligible or missing authorisation (FR-017/FR-018)", () => {
    expect(evaluateBookingReadiness({ eligibilityStatus: "pending", hasActiveNoticeAuthorisation: true }).ready).toBe(false);
    expect(evaluateBookingReadiness({ eligibilityStatus: "eligible", hasActiveNoticeAuthorisation: false }).ready).toBe(false);
    expect(evaluateBookingReadiness({ eligibilityStatus: "eligible", hasActiveNoticeAuthorisation: true }).ready).toBe(true);
  });

  it("generates deterministic WAT->UTC slots excluding blackouts and checks cutoff (FR-024/FR-026)", () => {
    // 2027-01-11 is Monday (UTC day 1), 2027-01-12 is Tuesday (blacked out)
    const slots = generateSlotWindowsWat({
      fromDateIso: "2027-01-11",
      toDateIso: "2027-01-12",
      dayOfWeekMask: [1, 2],
      startMinuteWat: 9 * 60, // 09:00 WAT = 08:00 UTC
      endMinuteWat: 10 * 60,  // 10:00 WAT = 09:00 UTC
      slotDurationMinutes: 30,
      blackoutDates: ["2027-01-12"]
    });
    expect(slots).toHaveLength(2);
    expect(slots[0]?.slotStartUtc.toISOString()).toBe("2027-01-11T08:00:00.000Z");
    expect(slots[1]?.slotStartUtc.toISOString()).toBe("2027-01-11T08:30:00.000Z");

    const now = Date.UTC(2027, 0, 11, 0, 0, 0);
    expect(isWithinRescheduleCutoff(new Date(now + 10 * 3_600_000), 24, now)).toBe(true);
    expect(isWithinRescheduleCutoff(new Date(now + 30 * 3_600_000), 24, now)).toBe(false);
  });
});
