"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { AccessibleChartWithTable, type ChartDatum } from "@/components/ui/accessible-chart";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, formatApiError } from "@/lib/api-client";
import { INSTITUTION_NAV, SYN_COHORT_ROWS } from "@/lib/synthetic-fixtures";

const PREVIEW_CHART: readonly ChartDatum[] = SYN_COHORT_ROWS.map((row) => ({
  key: row.id,
  label: row.faculty,
  value: row.completed,
  suppressed: row.completed === null,
  note: row.completed === null ? "Complementary suppression active" : `${row.enrolled} enrolled`
}));

interface CohortAnalyticsResponse {
  readonly floorK?: number;
  readonly cells?: readonly {
    readonly key?: string;
    readonly label?: string;
    readonly count?: number | null;
    readonly suppressed?: boolean;
  }[];
}

export default function InstitutionDashboardPage() {
  const [chartData, setChartData] = useState<readonly ChartDatum[]>(PREVIEW_CHART);
  const [floorK, setFloorK] = useState(5);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);

  const loadAnalytics = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<CohortAnalyticsResponse>("/api/v1/institution/analytics/cohorts");
      if (payload.floorK) setFloorK(payload.floorK);
      if (Array.isArray(payload.cells) && payload.cells.length > 0) {
        setChartData(
          payload.cells.map((c, idx) => ({
            key: c.key ?? `cell-${idx}`,
            label: c.label ?? `Group ${idx + 1}`,
            value: c.count ?? null,
            suppressed: Boolean(c.suppressed || c.count === null)
          }))
        );
      }
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setChartData(PREVIEW_CHART);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Aggregate-Only Default"
      description="Monitor cohort onboarding, appointment completion, SLA adherence, and authorised financial summaries. Individual student clinical records are never displayed by default."
      navItems={INSTITUTION_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void loadAnalytics()}
      />

      <section
        id="privacy"
        className="rounded-xl border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]"
      >
        <strong>Small-Group Suppression Active (k &ge; {floorK}):</strong> Cohort cells smaller than the
        configured privacy floor are masked server-side along with complementary cells so counts
        cannot be reconstructed by subtraction. Student-level access requires a specifically
        authorised role, MFA, and documented purpose.
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Enrolled (Synthetic)"
          value={209}
          hint="Across 3 synthetic academic units"
          badge="PRG-SYN-2026-A"
          badgeTone="teal"
        />
        <MetricCard
          label="Completed Screening"
          value="156+"
          hint={`Small faculty masked (k >= ${floorK})`}
          badge="Aggregate"
          badgeTone="teal"
        />
        <MetricCard
          label="Pending Appointments"
          value="49+"
          hint="Includes upcoming booked windows"
          badge="On Track"
          badgeTone="success"
        />
        <MetricCard
          label="Suppressed Cells"
          value={chartData.filter((d) => d.suppressed).length}
          hint={`Privacy floor k = ${floorK}`}
          badge="Privacy Floor"
          badgeTone="purple"
        />
      </div>

      <AccessibleChartWithTable
        title={`Completion by Academic Unit (k >= ${floorK} Enforced)`}
        description="Hatched stripes indicate privacy-suppressed cells below the k-anonymity floor. Toggle table view for screen-reader and keyboard comparison."
        unitLabel="students"
        floorK={floorK}
        data={chartData}
      />

      <WorkspaceBootstrapView
        workspaceKey="institution"
        emptyHint="No cohort analytics available yet. Import a synthetic roster to populate aggregate metrics."
      />

      <section id="exports" className="grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-[#DCE2EC] bg-white p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#272968]">Dual-Checked Async Exports</h2>
            <StatusChip label="FR-051" tone="teal" />
          </div>
          <p className="text-sm leading-6 text-[#333333]">
            Exports expire quickly, carry a synthetic non-production watermark, and re-verify your
            active role and membership at download time before releasing CSV bytes.
          </p>
        </article>
        <article className="rounded-xl border border-[#DCE2EC] bg-white p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#272968]">Non-Punitive Governance</h2>
            <StatusChip label="Policy Locked" tone="purple" />
          </div>
          <p className="text-sm leading-6 text-[#333333]">
            AP Care does not automate expulsion, admission denial, or disciplinary workflows from
            screening outcomes.
          </p>
        </article>
      </section>
    </WorkspaceShell>
  );
}
