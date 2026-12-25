"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { QA_NAV, SYN_PARTNERS } from "@/lib/synthetic-fixtures";

interface CredRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly capability: string;
  readonly credential: string;
  readonly status: string;
}

export default function QaCredentialsPage() {
  const [rows, setRows] = useState<readonly CredRow[]>(SYN_PARTNERS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [credId, setCredId] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<{ id?: string; code?: string; legalName?: string; name?: string; capability?: string; status?: string }[] | { items?: { id?: string; code?: string; legalName?: string; name?: string; capability?: string; status?: string }[] }>("/api/v1/ops/labs");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((p, i) => ({
          id: p.id ?? `lab-${i}`,
          code: p.code ?? `LAB-${i + 1}`,
          name: p.legalName ?? p.name ?? "Partner Facility",
          capability: p.capability ?? "Primary / Confirmatory",
          credential: "Dual-control verification required",
          status: p.status ?? "Pending"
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

  async function verifyCredential(decision: "verify" | "reject") {
    if (!credId.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost(`/api/v1/qa/credentials/${encodeURIComponent(credId.trim())}/verify`, {
        decision
      });
      setFeedback(`Credential ${decision === "verify" ? "verified" : "rejected"} under QA dual-control SoD.`);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="MLSCN Credentials"
      description="Verify partner laboratory licensing, external quality assessment (EQA) evidence, and confirmatory accreditation expiry dates. Expired credentials fail closed."
      navItems={QA_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Facilities Listed" value={rows.length} hint="MLSCN verification gate" badge="M05" badgeTone="success" />
        <MetricCard label="Expired / Blocked" value={rows.filter((r) => r.status.toLowerCase().includes("block") || r.status.toLowerCase().includes("suspend")).length} hint="Cannot accept new assignments" badge="Gate Active" badgeTone="presumptive" />
        <MetricCard label="Live Regulator Link" value="NONE" hint="Manual verification pre-Gate B" badge="WNT-004" badgeTone="neutral" />
      </div>

      <section className="flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <label className="min-w-[220px] flex-1 text-xs">
          <span className="font-semibold text-[#272968]">Credential UUID (Dual-Control Verification)</span>
          <input type="text" value={credId} onChange={(e) => setCredId(e.target.value)} placeholder="01950000-0000-7000-8000-..." className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
        </label>
        <button type="button" disabled={busy || !credId.trim()} onClick={() => void verifyCredential("verify")} className="min-h-[44px] rounded-lg bg-[#166534] px-4 text-xs font-semibold text-white disabled:opacity-50">
          Verify Credential
        </button>
        <button type="button" disabled={busy || !credId.trim()} onClick={() => void verifyCredential("reject")} className="min-h-[44px] rounded-lg border border-[#991B1B] px-4 text-xs font-semibold text-[#991B1B] disabled:opacity-50">
          Reject
        </button>
        {feedback ? <p role="status" className="w-full text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      </section>

      <DataTable
        caption="MLSCN Verification Queue (M05)"
        rows={rows}
        searchPlaceholder="Filter lab code or capability..."
        searchText={(p) => `${p.code} ${p.name} ${p.capability} ${p.credential}`}
        columns={[
          { key: "code", header: "Lab Code", render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "name", header: "Facility", render: (p) => p.name },
          { key: "cap", header: "Scope", render: (p) => p.capability },
          { key: "cred", header: "Licence / EQA", render: (p) => p.credential },
          { key: "st", header: "Verification", render: (p) => <StatusChip label={p.status} tone={p.status.toLowerCase() === "active" || p.status.toLowerCase() === "verified" ? "success" : "presumptive"} /> }
        ]}
      />
    </WorkspaceShell>
  );
}
