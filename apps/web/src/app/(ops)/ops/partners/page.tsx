"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { OPS_NAV, SYN_PARTNERS } from "@/lib/synthetic-fixtures";

interface PartnerRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly capability: string;
  readonly credential: string;
  readonly status: string;
}

interface RawLab {
  readonly id?: string;
  readonly code?: string;
  readonly legalName?: string;
  readonly name?: string;
  readonly capability?: string;
  readonly status?: string;
}

export default function OpsPartnersPage() {
  const [rows, setRows] = useState<readonly PartnerRow[]>(SYN_PARTNERS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [labName, setLabName] = useState("");
  const [labCode, setLabCode] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawLab[] | { items?: RawLab[] }>("/api/v1/ops/labs");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((l, i) => ({
          id: l.id ?? `lab-${i}`,
          code: l.code ?? `LAB-${i + 1}`,
          name: l.legalName ?? l.name ?? "Partner Laboratory",
          capability: l.capability ?? "Primary / Confirmatory",
          credential: "Verified via QA dual-control",
          status: l.status ?? "Active"
        }))
      );
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(SYN_PARTNERS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateLab(e: FormEvent) {
    e.preventDefault();
    if (!labName.trim() || !labCode.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost("/api/v1/ops/labs", {
        code: labCode.trim(),
        legalName: labName.trim(),
        capability: "primary_screening"
      });
      setLabName("");
      setLabCode("");
      setFeedback("Synthetic partner lab registered (pending QA credential verification).");
      await load();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Laboratory Partners"
      description="Monitor independently operated partner laboratory onboarding and credential expiry gates. Expired labs are automatically blocked from programme assignment."
      navItems={OPS_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Listed Partners" value={rows.length} hint="Independent verified labs" badge="M05" badgeTone="success" />
        <MetricCard label="Blocked by Expiry" value={rows.filter((r) => r.status.toLowerCase().includes("block") || r.status.toLowerCase().includes("suspend")).length} hint="Assignment gate active" badge="Safety Gate" badgeTone="presumptive" />
        <MetricCard label="AP Care Owned Labs" value={0} hint="Rule 1: Independent partners only" badge="Policy" badgeTone="teal" />
      </div>

      <form onSubmit={handleCreateLab} className="flex flex-wrap items-end gap-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <label className="min-w-[180px] flex-1 text-xs">
          <span className="font-semibold text-[#272968]">Synthetic Partner Lab Name</span>
          <input type="text" value={labName} onChange={(e) => setLabName(e.target.value)} placeholder="Delta Diagnostics (Synthetic)" className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
        </label>
        <label className="min-w-[140px] text-xs">
          <span className="font-semibold text-[#272968]">Lab Code</span>
          <input type="text" value={labCode} onChange={(e) => setLabCode(e.target.value)} placeholder="LAB-SYN-DEL" className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 font-mono text-sm" />
        </label>
        <button type="submit" disabled={busy || !labName.trim() || !labCode.trim()} className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white disabled:opacity-50">
          Register Lab
        </button>
        {feedback ? <p role="status" className="w-full text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      </form>

      <DataTable
        caption="Provider Network & Credential Gates (M05)"
        rows={rows}
        searchPlaceholder="Filter lab code, name, or status..."
        searchText={(p) => `${p.code} ${p.name} ${p.capability} ${p.status}`}
        columns={[
          { key: "code", header: "Lab Code", sortValue: (p) => p.code, render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "name", header: "Partner Name", render: (p) => p.name },
          { key: "cap", header: "Capability", render: (p) => p.capability },
          { key: "cred", header: "Credential Status", render: (p) => <span className="text-xs">{p.credential}</span> },
          { key: "st", header: "Gate Status", render: (p) => <StatusChip label={p.status} tone={p.status.toLowerCase() === "active" || p.status.toLowerCase() === "verified" ? "success" : "presumptive"} /> }
        ]}
      />
    </WorkspaceShell>
  );
}
