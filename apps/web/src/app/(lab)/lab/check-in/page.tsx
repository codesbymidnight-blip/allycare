"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LAB_NAV } from "@/lib/synthetic-fixtures";

const CHECK_INS = [
  { id: "ci-1", passRef: "SYN-PASS-101", studentRef: "SYN-STU-A-014", window: "09:00–10:00 WAT", status: "Arrived" },
  { id: "ci-2", passRef: "SYN-PASS-102", studentRef: "SYN-STU-A-019", window: "09:00–10:00 WAT", status: "Waiting ID Check" },
  { id: "ci-3", passRef: "SYN-PASS-103", studentRef: "SYN-STU-A-022", window: "10:00–11:00 WAT", status: "Scheduled" }
];

export default function LabCheckInPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Check-In"
      description="Verify synthetic student identity and active appointment window prior to issuing a pseudonymised specimen order."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />
      <DataTable
        caption="Synthetic Arrival Check-In Queue"
        rows={CHECK_INS}
        searchPlaceholder="Filter pass or ref..."
        searchText={(r) => `${r.passRef} ${r.studentRef} ${r.status}`}
        columns={[
          { key: "pass", header: "Pass Ref", sortValue: (r) => r.passRef, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.passRef}</span> },
          { key: "stu", header: "Student Ref", render: (r) => <span className="font-mono">{r.studentRef}</span> },
          { key: "win", header: "Window", render: (r) => r.window },
          {
            key: "st",
            header: "Status",
            render: (r) => <StatusChip label={r.status} tone={r.status === "Arrived" ? "success" : "teal"} />
          }
        ]}
      />
    </WorkspaceShell>
  );
}
