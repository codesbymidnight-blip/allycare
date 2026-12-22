import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, generateUuidV7 } from "@ap-care/shared";
import { z } from "zod";
import { loadEnv } from "../../../shared/config/env.js";
import {
  DomainError,
  forbiddenError,
  notFoundAntiEnumError
} from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import {
  applySmallGroupSuppression,
  buildExportWatermark,
  escapeCsvCell,
  type SuppressionInputCell
} from "../domain/suppression.policy.js";
import { ReportingRepository } from "../infrastructure/reporting.repository.js";

const createExportSchema = z.object({
  exportType: z.enum(["cohort_aggregate_csv", "finance_ledger_csv", "audit_summary_csv"])
});

@Injectable()
export class ReportingService {
  private readonly env = loadEnv();

  constructor(
    @Inject(ReportingRepository) private readonly repo: ReportingRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  private isSyntheticBannerEnabled(): boolean {
    return this.env.APP_ENV !== "production";
  }

  async studentBootstrap(actor: SessionActor) {
    this.policy.assertCan(actor, "workspace:student");
    const summary = await this.repo.getStudentBootstrapSummary(actor);
    return {
      workspace: "STUDENT_PORTAL",
      brandName: this.env.APP_BRAND_NAME,
      syntheticBanner: this.isSyntheticBannerEnabled(),
      lastUpdatedAtUtc: new Date().toISOString(),
      summary
    };
  }

  async labBootstrap(actor: SessionActor) {
    this.policy.assertCan(actor, "workspace:lab");
    const summary = await this.repo.getLabBootstrapSummary(actor);
    return {
      workspace: "LABORATORY_PORTAL",
      brandName: this.env.APP_BRAND_NAME,
      syntheticBanner: this.isSyntheticBannerEnabled(),
      lastUpdatedAtUtc: new Date().toISOString(),
      summary
    };
  }

  async institutionBootstrap(actor: SessionActor) {
    this.policy.assertCan(actor, "workspace:institution");
    const analytics = await this.computeCohortSuppression(actor);
    return {
      workspace: "UNIVERSITY_DASHBOARD",
      brandName: this.env.APP_BRAND_NAME,
      syntheticBanner: this.isSyntheticBannerEnabled(),
      lastUpdatedAtUtc: new Date().toISOString(),
      aggregateOnlyDefault: true,
      summary: analytics
    };
  }

  async opsBootstrap(actor: SessionActor) {
    this.policy.assertCan(actor, "workspace:ops");
    const summary = await this.repo.getOpsBootstrapSummary(actor);
    return {
      workspace: "AP_CARE_OPS_CONSOLE",
      brandName: this.env.APP_BRAND_NAME,
      syntheticBanner: this.isSyntheticBannerEnabled(),
      lastUpdatedAtUtc: new Date().toISOString(),
      summary
    };
  }

  async qaBootstrap(actor: SessionActor) {
    this.policy.assertCan(actor, "workspace:qa");
    const summary = await this.repo.getQaBootstrapSummary(actor);
    return {
      workspace: "QUALITY_AUDIT_WORKSPACE",
      brandName: this.env.APP_BRAND_NAME,
      syntheticBanner: this.isSyntheticBannerEnabled(),
      lastUpdatedAtUtc: new Date().toISOString(),
      summary
    };
  }

  private async computeCohortSuppression(actor: SessionActor) {
    const floorK = await this.repo.getTenantSuppressionFloor(actor);
    const counts = await this.repo.getCohortStageCounts(actor);
    const cells: SuppressionInputCell[] = [
      { key: "eligible", label: "Eligible Students", count: counts.eligible },
      { key: "ineligible", label: "Ineligible Students", count: counts.ineligible },
      { key: "pending", label: "Pending Review", count: counts.pending }
    ];
    return applySmallGroupSuppression(cells, floorK);
  }

  async getInstitutionCohortAnalytics(
    actor: SessionActor,
    overrideCells?: readonly SuppressionInputCell[]
  ) {
    this.policy.assertCan(actor, "analytics:institution_aggregate");
    if (overrideCells) {
      const floorK = await this.repo.getTenantSuppressionFloor(actor);
      return {
        aggregateOnly: true,
        ...applySmallGroupSuppression(overrideCells, floorK)
      };
    }
    return {
      aggregateOnly: true,
      ...(await this.computeCohortSuppression(actor))
    };
  }

  async requestExport(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "export:request");
    const parsed = createExportSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Export Request",
        message: "Please choose a supported export type."
      });
    }

    const floorK = await this.repo.getTenantSuppressionFloor(actor);
    const watermarkText = buildExportWatermark(this.env.APP_ENV);
    const analytics = await this.computeCohortSuppression(actor);

    const lines: string[] = [
      `# ${watermarkText}`,
      `# export_type=${parsed.data.exportType} suppression_floor_k=${floorK}`,
      "metric_key,metric_label,display_count,suppressed,suppression_reason",
      ...analytics.cells.map((c) =>
        [
          escapeCsvCell(c.key),
          escapeCsvCell(c.label),
          escapeCsvCell(c.displayCount),
          escapeCsvCell(String(c.suppressed)),
          escapeCsvCell(c.suppressionReason)
        ].join(",")
      )
    ];

    const expiresAtUtc = new Date(Date.now() + 15 * 60_000);
    const row = await this.repo.createExportJob(actor, {
      id: generateUuidV7(),
      exportType: parsed.data.exportType,
      suppressionFloorK: floorK,
      watermarkText,
      payloadCsv: lines.join("\n"),
      rowCount: analytics.cells.length,
      expiresAtUtc
    });

    return {
      id: row.id,
      exportType: row.exportType,
      status: row.status,
      suppressionFloorK: row.suppressionFloorK,
      watermarkText: row.watermarkText,
      rowCount: row.rowCount,
      expiresAtUtc: row.expiresAtUtc.toISOString(),
      createdAtUtc: row.createdAtUtc.toISOString()
    };
  }

  async getExportStatus(actor: SessionActor, jobId: string) {
    this.policy.assertCan(actor, "export:download");
    const row = await this.repo.findExportById(actor, jobId);
    if (!row) throw notFoundAntiEnumError();
    return {
      id: row.id,
      exportType: row.exportType,
      status: row.expiresAtUtc.getTime() <= Date.now() ? "expired" : row.status,
      suppressionFloorK: row.suppressionFloorK,
      watermarkText: row.watermarkText,
      rowCount: row.rowCount,
      downloadedCount: row.downloadedCount,
      expiresAtUtc: row.expiresAtUtc.toISOString(),
      createdAtUtc: row.createdAtUtc.toISOString()
    };
  }

  /**
   * Dual-Point AuthZ Download (FR-051):
   * Re-verifies live active membership matching `requestedRoleCode` before serving CSV!
   */
  async downloadExport(actor: SessionActor, jobId: string) {
    this.policy.assertCan(actor, "export:download");
    const row = await this.repo.findExportById(actor, jobId);
    if (!row) throw notFoundAntiEnumError();

    if (row.expiresAtUtc.getTime() <= Date.now()) {
      throw new DomainError({
        code: ERROR_CODES.ERR_EXPORT_EXPIRED,
        status: 410,
        title: "Export Expired",
        message: "This export link has expired. Please generate a new export."
      });
    }

    const stillActive = await this.repo.hasActiveMembershipForRole(
      actor.userId,
      row.tenantId,
      row.requestedRoleCode
    );
    if (!stillActive) {
      await this.repo.recordExportDownloadAudit(actor, row.id, "EXPORT_DOWNLOAD_REVOKED");
      throw forbiddenError(
        ERROR_CODES.ERR_EXPORT_ACCESS_REVOKED,
        "Your authorisation for this export has changed or been revoked since the export was requested."
      );
    }

    await this.repo.recordExportDownloadAudit(actor, row.id, "EXPORT_DOWNLOADED");
    return {
      id: row.id,
      filename: `ap-care-${row.exportType}-${row.id.slice(-8)}.csv`,
      contentType: "text/csv; charset=utf-8",
      watermarkText: row.watermarkText,
      csv: row.payloadCsv ?? ""
    };
  }
}
