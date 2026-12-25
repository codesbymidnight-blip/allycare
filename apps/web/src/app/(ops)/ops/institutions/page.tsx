"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { OPS_NAV, SYN_INSTITUTIONS } from "@/lib/synthetic-fixtures";

interface TenantRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly type: string;
  readonly status: string;
  readonly kFloor: number;
}

interface RawTenant {
  readonly id?: string;
  readonly slug?: string;
  readonly code?: string;
  readonly name?: string;
  readonly institutionType?: string;
  readonly status?: string;
  readonly privacyFloorK?: number;
}

export default function OpsInstitutionsPage() {
  const [rows, setRows] = useState<readonly TenantRow[]>(SYN_INSTITUTIONS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawTenant[] | { items?: RawTenant[] }>("/api/v1/ops/tenants");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((t, i) => ({
          id: t.id ?? `ten-${i}`,
          code: t.code ?? t.slug ?? `TEN-${i + 1}`,
          name: t.name ?? "Synthetic Institution",
          type: t.institutionType ?? "University",
          status: t.status ?? "Active",
          kFloor: t.privacyFloorK ?? 5
        }))
      );
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(SYN_INSTITUTIONS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newSlug.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost("/api/v1/ops/tenants", {
        name: newName.trim(),
        slug: newSlug.trim(),
        institutionType: "university"
      });
      setNewName("");
      setNewSlug("");
      setFeedback("Synthetic tenant created cleanly.");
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
      workspaceBadge="Institution Tenants"
      description="Manage institution tenant records, privacy suppression floors (k), and onboarding readiness. Operational roles never receive automatic clinical access."
      navItems={OPS_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Listed Tenants" value={rows.length} hint="100% synthetic institutions" badge="FORCE RLS" badgeTone="teal" />
        <MetricCard label="Default k Floor" value="k >= 5" hint="Server-side suppression enforced" badge="Privacy" badgeTone="purple" />
        <MetricCard label="Live Pilot MOUs" value={0} hint="Blocked pending Gate B" badge="NO-GO" badgeTone="neutral" />
      </div>

      <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <label className="min-w-[180px] flex-1 text-xs">
          <span className="font-semibold text-[#272968]">Synthetic Tenant Name</span>
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Synthetic College Gamma" className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
        </label>
        <label className="min-w-[140px] text-xs">
          <span className="font-semibold text-[#272968]">Code / Slug</span>
          <input type="text" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="ten-syn-c" className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 font-mono text-sm" />
        </label>
        <button type="submit" disabled={busy || !newName.trim() || !newSlug.trim()} className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white disabled:opacity-50">
          Onboard Tenant
        </button>
        {feedback ? <p role="status" className="w-full text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      </form>

      <DataTable
        caption="Institution Directory (M02)"
        rows={rows}
        searchPlaceholder="Filter tenant code or name..."
        searchText={(t) => `${t.code} ${t.name} ${t.type}`}
        columns={[
          { key: "code", header: "Tenant Code", sortValue: (t) => t.code, render: (t) => <span className="font-mono font-semibold text-[#272968]">{t.code}</span> },
          { key: "name", header: "Institution Name", sortValue: (t) => t.name, render: (t) => t.name },
          { key: "type", header: "Type", render: (t) => t.type },
          { key: "k", header: "Suppression Floor", render: (t) => <span className="font-mono text-[#1D6F77]">k &ge; {t.kFloor}</span> },
          { key: "status", header: "Status", render: (t) => <StatusChip label={t.status} tone="success" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
