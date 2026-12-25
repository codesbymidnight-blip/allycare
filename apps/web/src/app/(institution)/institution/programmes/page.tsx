"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, formatApiError } from "@/lib/api-client";
import { INSTITUTION_NAV, SYN_PROGRAMMES } from "@/lib/synthetic-fixtures";

interface ProgrammeRow {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly type: string;
  readonly status: string;
  readonly feeSummary: string;
  readonly labPartner: string;
}

interface RawProgramme {
  readonly id?: string;
  readonly code?: string;
  readonly title?: string;
  readonly name?: string;
  readonly programmeType?: string;
  readonly status?: string;
}

export default function InstitutionProgrammesPage() {
  const [rows, setRows] = useState<readonly ProgrammeRow[]>(SYN_PROGRAMMES);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawProgramme[] | { items?: RawProgramme[] }>("/api/v1/programmes");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((p, i) => ({
          id: p.id ?? `prog-${i}`,
          code: p.code ?? `PRG-${i + 1}`,
          title: p.title ?? p.name ?? "Institutional Programme",
          type: p.programmeType ?? "Screening Coordination",
          status: p.status ?? "Draft",
          feeSummary: "Configured per contract (outcome-independent)",
          labPartner: "Assigned verified partner labs"
        }))
      );
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(SYN_PROGRAMMES);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeCount = rows.filter((r) => r.status.toLowerCase() === "active" || r.status.toLowerCase() === "published").length;

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Institutional Programmes"
      description="Review institution-approved healthcare and screening coordination programmes, configured partner assignments, and governance approval state."
      navItems={INSTITUTION_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void load()}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Active Programmes" value={activeCount} hint="Synced from M03" badge="Live" badgeTone="success" />
        <MetricCard label="Total Listed" value={rows.length} hint="Configurable programme types" badge="M03" badgeTone="purple" />
        <MetricCard label="Adverse Action Hooks" value={0} hint="Blocked permanently by policy" badge="Rule 8" badgeTone="teal" />
      </div>

      <DataTable
        caption="Institution Programmes (M03)"
        rows={rows}
        searchPlaceholder="Filter programme code or type..."
        searchText={(p) => `${p.code} ${p.title} ${p.type} ${p.status}`}
        columns={[
          { key: "code", header: "Code", sortValue: (p) => p.code, render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "title", header: "Programme Title", render: (p) => p.title },
          { key: "type", header: "Category", render: (p) => p.type },
          { key: "lab", header: "Assigned Labs", render: (p) => <span className="text-xs">{p.labPartner}</span> },
          { key: "fee", header: "Fee Model", render: (p) => <span className="text-xs text-[#5E5399]">{p.feeSummary}</span> },
          {
            key: "status",
            header: "Status",
            render: (p) => (
              <StatusChip
                label={p.status}
                tone={p.status.toLowerCase() === "active" || p.status.toLowerCase() === "published" ? "success" : "neutral"}
              />
            )
          }
        ]}
      />
    </WorkspaceShell>
  );
}
