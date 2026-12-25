"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LAB_NAV, SYN_SPECIMENS } from "@/lib/synthetic-fixtures";

export default function LabSpecimensPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Chain of Custody"
      description="Inspect pseudonymised non-PII specimen codes, append-only custody events, and rejection/recollection tracking (zero fee double-charge)."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />
      <DataTable
        caption="Synthetic Specimen Chain-of-Custody Log"
        rows={SYN_SPECIMENS}
        searchPlaceholder="Filter specimen code..."
        searchText={(r) => `${r.code} ${r.custodyState} ${r.handler}`}
        columns={[
          { key: "code", header: "Specimen ID", sortValue: (r) => r.code, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.code}</span> },
          { key: "prog", header: "Programme", render: (r) => <span className="font-mono text-xs">{r.programme}</span> },
          {
            key: "state",
            header: "Custody State",
            render: (r) => (
              <StatusChip
                label={r.custodyState}
                tone={
                  r.custodyState.includes("Rejected")
                    ? "warning"
                    : r.custodyState.includes("Transit")
                      ? "purple"
                      : "teal"
                }
              />
            )
          },
          { key: "handler", header: "Last Handler / Reason", render: (r) => r.handler },
          { key: "time", header: "Updated (UTC)", sortValue: (r) => r.updatedAt, render: (r) => <span className="font-mono text-xs">{r.updatedAt}</span> }
        ]}
      />
    </WorkspaceShell>
  );
}
