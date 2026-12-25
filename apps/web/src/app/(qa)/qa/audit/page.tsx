"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, formatApiError } from "@/lib/api-client";
import { QA_NAV, SYN_AUDIT_EVENTS } from "@/lib/synthetic-fixtures";

interface AuditRow {
  readonly id: string;
  readonly action: string;
  readonly actorRole: string;
  readonly resource: string;
  readonly recordedAt: string;
}

interface RawAuditResponse {
  readonly items?: readonly {
    readonly id?: string;
    readonly action?: string;
    readonly actorRole?: string;
    readonly resourceType?: string;
    readonly resource?: string;
    readonly occurredAtUtc?: string;
    readonly createdAtUtc?: string;
  }[];
  readonly nextCursor?: string | null;
}

export default function QaAuditPage() {
  const [rows, setRows] = useState<readonly AuditRow[]>(SYN_AUDIT_EVENTS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [correlationFilter, setCorrelationFilter] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = useCallback(async (cursor?: string) => {
    setMode("loading");
    setError(null);
    try {
      const qs = new URLSearchParams({ limit: "50" });
      if (cursor) qs.set("cursor", cursor);
      if (correlationFilter.trim()) qs.set("correlationId", correlationFilter.trim());
      const payload = await apiGet<RawAuditResponse>(`/api/v1/qa/audit-logs?${qs.toString()}`);
      const list = payload.items ?? [];
      setRows(
        list.map((a, i) => ({
          id: a.id ?? `aud-${i}`,
          action: a.action ?? "AUDIT_EVENT",
          actorRole: a.actorRole ?? "SYSTEM",
          resource: a.resourceType ?? a.resource ?? "resource",
          recordedAt: a.occurredAtUtc ?? a.createdAtUtc ?? "UTC"
        }))
      );
      setNextCursor(payload.nextCursor ?? null);
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(SYN_AUDIT_EVENTS);
      setNextCursor(null);
      setMode("preview");
    }
  }, [correlationFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Immutable Audit Trail"
      description="Inspect append-only security, clinical access, Break-Glass, export, and financial audit events. Direct mutation or deletion is revoked at the database layer."
      navItems={QA_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />

      <section className="rounded-xl border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]">
        <strong>Immutability Enforced:</strong> The <code>audit_events</code> table grants INSERT
        and restricted SELECT only. Runtime roles hold zero UPDATE or DELETE privileges, preserving
        defensible chain-of-evidence integrity.
      </section>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <label className="min-w-[220px] flex-1 text-xs">
          <span className="font-semibold text-[#272968]">Filter by Correlation ID</span>
          <input
            type="text"
            value={correlationFilter}
            onChange={(e) => setCorrelationFilter(e.target.value)}
            placeholder="corr-..."
            className="mt-1 min-h-[40px] w-full rounded-lg border border-[#6E7C91] px-3 font-mono text-sm"
          />
        </label>
        <button type="button" onClick={() => void load()} className="min-h-[40px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white">
          Query Audit Logs
        </button>
        {nextCursor ? (
          <button type="button" onClick={() => void load(nextCursor)} className="min-h-[40px] rounded-lg border border-[#3B3E95] px-4 text-xs font-semibold text-[#3B3E95]">
            Next Page →
          </button>
        ) : null}
      </div>

      <DataTable
        caption="Append-Only Audit Events (M12)"
        rows={rows}
        searchPlaceholder="Filter action, role, or resource..."
        searchText={(a) => `${a.action} ${a.actorRole} ${a.resource}`}
        columns={[
          { key: "action", header: "Action", sortValue: (a) => a.action, render: (a) => <span className="font-mono font-semibold text-[#272968]">{a.action}</span> },
          { key: "role", header: "Actor Role", render: (a) => <StatusChip label={a.actorRole} tone="purple" /> },
          { key: "resource", header: "Resource", render: (a) => <span className="font-mono text-xs">{a.resource}</span> },
          { key: "ts", header: "Recorded (UTC)", sortValue: (a) => a.recordedAt, render: (a) => <span className="font-mono text-xs text-[#5E5399]">{a.recordedAt}</span> }
        ]}
      />
    </WorkspaceShell>
  );
}
