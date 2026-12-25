"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LAB_NAV } from "@/lib/synthetic-fixtures";

const REFERRALS = [
  { id: "ref-1", refCode: "SYN-REF-401", specimen: "SYN-SPEC-1042", method: "GC-MS", targetLab: "LAB-SYN-CONF", status: "In Transit" },
  { id: "ref-2", refCode: "SYN-REF-402", specimen: "SYN-SPEC-1033", method: "LC-MS/MS", targetLab: "LAB-SYN-CONF", status: "Pending Verification" }
];

export default function LabReferralsPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Confirmatory Referrals"
      description="Track presumptive positive screens referred to accredited independent confirmatory reference laboratories (GC-MS / LC-MS/MS)."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />
      <DataTable
        caption="Synthetic Confirmatory Referral Tracking"
        rows={REFERRALS}
        columns={[
          { key: "ref", header: "Referral ID", render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.refCode}</span> },
          { key: "sp", header: "Specimen", render: (r) => <span className="font-mono">{r.specimen}</span> },
          { key: "method", header: "Method", render: (r) => <StatusChip label={r.method} tone="purple" /> },
          { key: "lab", header: "Reference Lab", render: (r) => r.targetLab },
          { key: "st", header: "Status", render: (r) => <StatusChip label={r.status} tone="presumptive" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
