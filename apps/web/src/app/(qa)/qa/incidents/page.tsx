"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { QA_NAV, SYN_CAPAS } from "@/lib/synthetic-fixtures";

export default function QaIncidentsPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Incidents & CAPA"
      description="Track quality incidents, turnaround-time breaches, specimen rejections, and corrective/preventive actions under Owner != Verifier separation of duties."
      navItems={QA_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Open CAPAs" value={1} hint="Awaiting independent verifier" badge="Open" badgeTone="presumptive" />
        <MetricCard label="Verified Closed" value={1} hint="Two distinct QA identities" badge="SoD Verified" badgeTone="success" />
        <MetricCard label="Self-Closure Guard" value="ENFORCED" hint="API + PG trigger block" badge="FR-054" badgeTone="purple" />
      </div>

      <DataTable
        caption="Synthetic CAPA Register (Owner != Verifier Enforced)"
        rows={SYN_CAPAS}
        searchPlaceholder="Filter CAPA title, lab, or status..."
        searchText={(c) => `${c.title} ${c.lab} ${c.status}`}
        columns={[
          { key: "title", header: "Incident / CAPA", render: (c) => <span className="font-medium text-[#272968]">{c.title}</span> },
          { key: "lab", header: "Partner Lab", render: (c) => <span className="font-mono">{c.lab}</span> },
          { key: "sev", header: "Severity", render: (c) => <StatusChip label={c.severity} tone={c.severity === "Medium" ? "presumptive" : "teal"} /> },
          { key: "owner", header: "Owner", render: (c) => <span className="font-mono text-xs">{c.owner}</span> },
          { key: "verifier", header: "Independent Verifier", render: (c) => <span className="font-mono text-xs text-[#5E5399]">{c.verifier}</span> },
          {
            key: "st",
            header: "Status",
            render: (c) => (
              <StatusChip label={c.status} tone={c.status === "Verified Closed" ? "success" : "purple"} />
            )
          }
        ]}
      />
    </WorkspaceShell>
  );
}
