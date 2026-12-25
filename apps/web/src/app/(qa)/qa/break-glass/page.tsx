"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { QA_NAV } from "@/lib/synthetic-fixtures";

interface BgRow {
  readonly id: string;
  readonly code: string;
  readonly requester: string;
  readonly window: string;
  readonly ref: string;
  readonly status: string;
}

interface AppealRow {
  readonly id: string;
  readonly code: string;
  readonly topic: string;
  readonly handler: string;
  readonly status: string;
}

const PREVIEW_BG: readonly BgRow[] = [
  { id: "bg-1", code: "BG-SYN-104", requester: "syn.ops.support@example.invalid", window: "30 min", ref: "CAPA-SYN-2026-01", status: "Pending QA Review" },
  { id: "bg-2", code: "BG-SYN-103", requester: "syn.ops.lead@example.invalid", window: "15 min", ref: "SUP-SYN-290", status: "Expired (Auto-Revoked)" }
];

const PREVIEW_APPEALS: readonly AppealRow[] = [
  { id: "ap-1", code: "APL-SYN-012", topic: "Confirmatory Retest Request", handler: "Independent QA + Partner MLS", status: "In Confidential Review" }
];

export default function QaBreakGlassPage() {
  const [bgRows, setBgRows] = useState<readonly BgRow[]>(PREVIEW_BG);
  const [appeals, setAppeals] = useState<readonly AppealRow[]>(PREVIEW_APPEALS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const [bgPayload, tPayload] = await Promise.all([
        apiGet<{ id?: string; requesterUserId?: string; ttlMinutes?: number; incidentRef?: string; status?: string }[] | { items?: { id?: string; requesterUserId?: string; ttlMinutes?: number; incidentRef?: string; status?: string }[] }>("/api/v1/qa/break-glass/requests"),
        apiGet<{ id?: string; category?: string; subject?: string; status?: string }[] | { items?: { id?: string; category?: string; subject?: string; status?: string }[] }>("/api/v1/support/tickets")
      ]);
      const bgList = Array.isArray(bgPayload) ? bgPayload : (bgPayload.items ?? []);
      const tList = Array.isArray(tPayload) ? tPayload : (tPayload.items ?? []);
      setBgRows(bgList.map((b, i) => ({ id: b.id ?? `bg-${i}`, code: b.id ?? `BG-${i + 1}`, requester: b.requesterUserId ?? "Ops Requester", window: `${b.ttlMinutes ?? 30} min`, ref: b.incidentRef ?? "—", status: b.status ?? "pending" })));
      setAppeals(tList.filter((t) => t.category === "clinical_appeal").map((a, i) => ({ id: a.id ?? `ap-${i}`, code: a.id ?? `APL-${i + 1}`, topic: a.subject ?? "Confidential Appeal", handler: "Independent QA + Partner MLS", status: a.status ?? "Open" })));
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setBgRows(PREVIEW_BG);
      setAppeals(PREVIEW_APPEALS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, decision: "approve" | "reject") {
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost(`/api/v1/qa/break-glass/${encodeURIComponent(id)}/decision`, { decision });
      setFeedback(`Break-Glass request ${id} ${decision}d (Checker != Requester enforced).`);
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
      workspaceBadge="Break-Glass & Appeals"
      description="Independently approve or reject time-bounded emergency access requests (Checker != Requester) and oversee confidential clinical appeals."
      navItems={QA_NAV}
    >
      <SyntheticClinicalNotice />
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />
      {feedback ? <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#166534]">{feedback}</p> : null}

      <DataTable
        caption="Break-Glass Dual-Approval Queue (FR-055)"
        rows={bgRows}
        searchPlaceholder="Filter request code or reference..."
        searchText={(b) => `${b.code} ${b.requester} ${b.ref} ${b.status}`}
        columns={[
          { key: "code", header: "Request ID", render: (b) => <span className="font-mono font-semibold text-[#272968]">{b.code}</span> },
          { key: "req", header: "Requester", render: (b) => <span className="font-mono text-xs">{b.requester}</span> },
          { key: "win", header: "TTL Window", render: (b) => <span className="font-mono">{b.window}</span> },
          { key: "ref", header: "Incident Ref", render: (b) => <span className="font-mono text-xs">{b.ref}</span> },
          {
            key: "st",
            header: "Status / Action",
            render: (b) => (
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip label={b.status} tone={b.status.toLowerCase().includes("pending") ? "presumptive" : "neutral"} />
                {mode === "live" && b.status.toLowerCase().includes("pending") ? (
                  <>
                    <button type="button" disabled={busy} onClick={() => void decide(b.id, "approve")} className="text-xs font-semibold text-[#166534] underline disabled:opacity-50">
                      Approve
                    </button>
                    <button type="button" disabled={busy} onClick={() => void decide(b.id, "reject")} className="text-xs font-semibold text-[#991B1B] underline disabled:opacity-50">
                      Reject
                    </button>
                  </>
                ) : null}
              </div>
            )
          }
        ]}
      />

      <DataTable
        caption="Confidential Clinical Appeals Queue (Non-Punitive Review)"
        rows={appeals}
        columns={[
          { key: "code", header: "Appeal ID", render: (a) => <span className="font-mono font-semibold text-[#272968]">{a.code}</span> },
          { key: "topic", header: "Topic", render: (a) => a.topic },
          { key: "handler", header: "Review Authority", render: (a) => a.handler },
          { key: "st", header: "Status", render: (a) => <StatusChip label={a.status} tone="purple" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
