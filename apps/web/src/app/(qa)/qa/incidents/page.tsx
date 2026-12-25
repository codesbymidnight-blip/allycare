"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPatch, apiPost, formatApiError } from "@/lib/api-client";
import { QA_NAV, SYN_CAPAS } from "@/lib/synthetic-fixtures";

interface CapaRow {
  readonly id: string;
  readonly title: string;
  readonly lab: string;
  readonly severity: string;
  readonly owner: string;
  readonly verifier: string;
  readonly status: string;
}

export default function QaIncidentsPage() {
  const [rows, setRows] = useState<readonly CapaRow[]>(SYN_CAPAS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<{ id?: string; title?: string; severity?: string; ownerUserId?: string; verifiedByUserId?: string; status?: string }[] | { items?: { id?: string; title?: string; severity?: string; ownerUserId?: string; verifiedByUserId?: string; status?: string }[] }>("/api/v1/qa/incidents");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((c, i) => ({
          id: c.id ?? `capa-${i}`,
          title: c.title ?? "Quality Incident",
          lab: "Assigned Lab",
          severity: c.severity ?? "Medium",
          owner: c.ownerUserId ?? "Assigned QA Owner",
          verifier: c.verifiedByUserId ?? "Pending independent verifier",
          status: c.status ?? "Open"
        }))
      );
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(SYN_CAPAS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openIncident(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost("/api/v1/qa/incidents", { title: title.trim(), severity });
      setTitle("");
      setFeedback("QA incident / CAPA opened cleanly.");
      await load();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function closeIncident(id: string) {
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPatch(`/api/v1/qa/incidents/${encodeURIComponent(id)}/close`, {
        evidenceRef: "SYN-EVIDENCE-DOC-001",
        verificationNotes: "Independently verified closed via QA workspace."
      });
      setFeedback(`CAPA ${id} verified closed (Owner != Verifier enforced).`);
      await load();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Incidents & CAPA"
      description="Track quality incidents, turnaround-time breaches, specimen rejections, and corrective/preventive actions under Owner != Verifier separation of duties."
      navItems={QA_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Open CAPAs" value={rows.filter((r) => r.status.toLowerCase() !== "verified closed" && r.status.toLowerCase() !== "closed").length} hint="Awaiting independent verifier" badge="Open" badgeTone="presumptive" />
        <MetricCard label="Verified Closed" value={rows.filter((r) => r.status.toLowerCase().includes("closed")).length} hint="Two distinct QA identities" badge="SoD Verified" badgeTone="success" />
        <MetricCard label="Self-Closure Guard" value="ENFORCED" hint="API + PG trigger block" badge="FR-054" badgeTone="purple" />
      </div>

      <form onSubmit={openIncident} className="flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <label className="min-w-[200px] flex-1 text-xs">
          <span className="font-semibold text-[#272968]">Open Quality Incident / CAPA</span>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe synthetic quality observation..." className="mt-1 min-h-[44px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
        </label>
        <select aria-label="Incident severity" value={severity} onChange={(e) => setSeverity(e.target.value)} className="min-h-[44px] rounded-lg border border-[#6E7C91] bg-white px-3 text-sm">
          <option value="low">low</option>
          <option value="medium">medium</option>
          <option value="high">high</option>
        </select>
        <button type="submit" disabled={busy || !title.trim()} className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white disabled:opacity-50">
          Open CAPA
        </button>
        {feedback ? <p role="status" className="w-full text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      </form>

      <DataTable
        caption="CAPA Register (Owner != Verifier Enforced)"
        rows={rows}
        searchPlaceholder="Filter CAPA title, lab, or status..."
        searchText={(c) => `${c.title} ${c.lab} ${c.status}`}
        columns={[
          { key: "title", header: "Incident / CAPA", render: (c) => <span className="font-medium text-[#272968]">{c.title}</span> },
          { key: "lab", header: "Partner Lab", render: (c) => <span className="font-mono">{c.lab}</span> },
          { key: "sev", header: "Severity", render: (c) => <StatusChip label={c.severity} tone={c.severity.toLowerCase() === "medium" || c.severity.toLowerCase() === "high" ? "presumptive" : "teal"} /> },
          { key: "owner", header: "Owner", render: (c) => <span className="font-mono text-xs">{c.owner}</span> },
          { key: "verifier", header: "Independent Verifier", render: (c) => <span className="font-mono text-xs text-[#5E5399]">{c.verifier}</span> },
          {
            key: "st",
            header: "Status / Action",
            render: (c) => (
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip label={c.status} tone={c.status.toLowerCase().includes("closed") ? "success" : "purple"} />
                {mode === "live" && !c.status.toLowerCase().includes("closed") ? (
                  <button type="button" disabled={busy} onClick={() => void closeIncident(c.id)} className="text-xs font-semibold text-[#1D6F77] underline disabled:opacity-50">
                    Verify Close
                  </button>
                ) : null}
              </div>
            )
          }
        ]}
      />
    </WorkspaceShell>
  );
}
