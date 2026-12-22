import { describe, expect, it } from "vitest";
import {
  enforceMandatoryAlertChannels,
  findForbiddenPhiTerm
} from "../src/modules/m10-comms/domain/comms.policy.js";
import {
  applySmallGroupSuppression,
  buildExportWatermark,
  escapeCsvCell
} from "../src/modules/m11-reporting/domain/suppression.policy.js";
import {
  canCloseCapa,
  canDecideBreakGlass,
  computeSlaDueAt,
  isConfidentialClinicalCategory
} from "../src/modules/m12-quality-audit/domain/qa-support.policy.js";

describe("Phase 5 pure domain policies (M10 comms, M11 suppression, M12 QA/support)", () => {
  it("blocks clinical outcomes, analytes, tokens, and OTPs in notifications (FR-045)", () => {
    expect(findForbiddenPhiTerm("Update", "Your presumptive positive result is ready")).not.toBeNull();
    expect(findForbiddenPhiTerm("Cannabis screen", "Check portal")).not.toBeNull();
    expect(findForbiddenPhiTerm("Code", "Your OTP 123456 expires soon")).not.toBeNull();
    expect(findForbiddenPhiTerm("Auth", "Bearer abc.def.ghi")).not.toBeNull();
    expect(
      findForbiddenPhiTerm(
        "Your AP Care update is ready",
        "Sign in to the portal to review your latest programme status."
      )
    ).toBeNull();
  });

  it("keeps security and legal notification channels locked ON regardless of preferences", () => {
    const allOff = { emailEnabled: false, smsEnabled: false, inAppEnabled: false };
    expect(enforceMandatoryAlertChannels("security", "email", allOff)).toBe(true);
    expect(enforceMandatoryAlertChannels("legal", "in_app", allOff)).toBe(true);
    expect(enforceMandatoryAlertChannels("appointment", "sms", allOff)).toBe(false);
  });

  it("enforces k >= 5, primary suppression, AND complementary suppression against subtraction attacks", () => {
    expect(() => applySmallGroupSuppression([{ key: "a", label: "A", count: 3 }], 4)).toThrow(
      /ERR_SUPPRESSION_FLOOR_INVALID/
    );

    const res = applySmallGroupSuppression(
      [
        { key: "eligible", label: "Eligible", count: 20 },
        { key: "pending", label: "Pending", count: 8 },
        { key: "ineligible", label: "Ineligible", count: 2 } // primary (< 5)
      ],
      5
    );
    const byKey = new Map(res.cells.map((c) => [c.key, c]));
    expect(byKey.get("ineligible")?.suppressed).toBe(true);
    expect(byKey.get("ineligible")?.displayCount).toBeNull();
    expect(byKey.get("ineligible")?.suppressionReason).toBe("primary");
    // Complementary suppression MUST mask next smallest non-zero cell (`pending` = 8)!
    expect(byKey.get("pending")?.suppressed).toBe(true);
    expect(byKey.get("pending")?.suppressionReason).toBe("complementary");
    expect(byKey.get("eligible")?.suppressed).toBe(false);
    expect(byKey.get("eligible")?.displayCount).toBe(20);
  });

  it("preserves exact zero counts when no primary suppression is triggered", () => {
    const res = applySmallGroupSuppression(
      [
        { key: "eligible", label: "Eligible", count: 12 },
        { key: "ineligible", label: "Ineligible", count: 0 },
        { key: "pending", label: "Pending", count: 6 }
      ],
      5
    );
    expect(res.cells.every((c) => !c.suppressed)).toBe(true);
    expect(res.total).toBe(18);
  });

  it("watermarks non-production exports and neutralises CSV formulas", () => {
    expect(buildExportWatermark("development")).toContain("SYNTHETIC DEMO DATA");
    expect(buildExportWatermark("staging")).toContain("SYNTHETIC DEMO DATA");
    expect(buildExportWatermark("production")).not.toContain("SYNTHETIC");
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("\"'=CMD|' /C calc'!A0\"");
    expect(escapeCsvCell(null)).toBe("SUPPRESSED");
  });

  it("enforces confidential appeal classification, SLA deadlines, and CAPA/Break-Glass SoD", () => {
    expect(isConfidentialClinicalCategory("result_dispute_appeal")).toBe(true);
    expect(isConfidentialClinicalCategory("booking_help")).toBe(false);

    const base = Date.parse("2026-12-22T12:00:00Z");
    expect(computeSlaDueAt("urgent", base).toISOString()).toBe("2026-12-22T16:00:00.000Z");

    expect(
      canCloseCapa({ ownerUserId: "u1", verifierUserId: "u1", evidenceObjectRef: "ev-1" })
    ).toEqual({ allowed: false, reason: "sod_violation" });
    expect(
      canCloseCapa({ ownerUserId: "u1", verifierUserId: "u2", evidenceObjectRef: "   " })
    ).toEqual({ allowed: false, reason: "evidence_required" });
    expect(
      canCloseCapa({ ownerUserId: "u1", verifierUserId: "u2", evidenceObjectRef: "s3://ev-1" })
    ).toEqual({ allowed: true });

    expect(
      canDecideBreakGlass({ requesterUserId: "u1", approverUserId: "u1", durationMinutes: 30 })
    ).toEqual({ allowed: false, reason: "sod_violation" });
    expect(
      canDecideBreakGlass({ requesterUserId: "u1", approverUserId: "u2", durationMinutes: 999 })
    ).toEqual({ allowed: false, reason: "invalid_duration" });
    expect(
      canDecideBreakGlass({ requesterUserId: "u1", approverUserId: "u2", durationMinutes: 30 })
    ).toEqual({ allowed: true });
  });
});
