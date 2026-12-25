"use client";

import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LAB_NAV, SYN_LAB_RESULTS } from "@/lib/synthetic-fixtures";

export default function LabResultsPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="MLS Review Queue"
      description="Draft entry is strictly separated from MLS professional authorisation. Preliminary immunoassay positives route to confirmatory testing with calm non-punitive wording."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />
      <DataTable
        caption="Synthetic Result Entry & MLS Authorisation Queue"
        rows={SYN_LAB_RESULTS}
        searchPlaceholder="Filter specimen or outcome..."
        searchText={(r) => `${r.specimenCode} ${r.outcome} ${r.status}`}
        columns={[
          { key: "code", header: "Specimen", sortValue: (r) => r.specimenCode, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.specimenCode}</span> },
          { key: "stage", header: "Stage", render: (r) => r.stage },
          {
            key: "outcome",
            header: "Taxonomy Enum",
            render: (r) => (
              <StatusChip
                label={r.outcome}
                tone={
                  r.outcome === "presumptive_positive"
                    ? "presumptive"
                    : r.outcome === "negative"
                      ? "success"
                      : "purple"
                }
              />
            )
          },
          { key: "control", header: "Control", render: (r) => r.dualControl },
          { key: "status", header: "Queue Status", render: (r) => r.status }
        ]}
      />
      <PresumptivePositiveCard />
    </WorkspaceShell>
  );
}
