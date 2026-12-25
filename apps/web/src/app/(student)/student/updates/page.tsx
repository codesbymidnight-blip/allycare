import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { WorkspaceShell } from "@/components/workspace-shell";
import { STUDENT_NAV } from "@/lib/synthetic-fixtures";

export default function StudentUpdatesPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Updates & Appeals"
      description="Track programme status milestones, review non-stigmatising clinical guidance, and submit confidential support or confirmatory review requests."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <section className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Synthetic Status Timeline</h2>
        <ol className="mt-4 space-y-3 border-l-2 border-[#C9C2E6] pl-4 text-sm">
          <li>
            <StatusChip label="Completed" tone="success" />{" "}
            <strong className="ml-2 text-[#272968]">Cohort Record Matched</strong>
            <p className="mt-1 text-xs text-[#5E5399]">Synthetic fixture · 2026-12-24</p>
          </li>
          <li>
            <StatusChip label="In Progress" tone="purple" />{" "}
            <strong className="ml-2 text-[#272968]">Authorisation &amp; Slot Selection</strong>
            <p className="mt-1 text-xs text-[#5E5399]">Complete onboarding before collection</p>
          </li>
          <li>
            <StatusChip label="Upcoming" tone="neutral" />{" "}
            <strong className="ml-2 text-[#272968]">Laboratory Review &amp; Release</strong>
            <p className="mt-1 text-xs text-[#5E5399]">Managed independently by partner lab</p>
          </li>
        </ol>
      </section>

      <PresumptivePositiveCard />

      <section className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Confidential Support &amp; Appeals</h2>
        <p className="mt-1 text-sm leading-6 text-[#333333]">
          Result dispute appeals are strictly hidden from general operations support desks at both
          API and database RLS layers and routed exclusively to authorised QA / clinical reviewers.
        </p>
        <p className="mt-2 rounded-lg bg-[#F4F7FB] p-3 text-xs text-[#5E5399]">
          Interactive ticket submission wires to <code>POST /api/v1/support/tickets</code> in Phase
          9 (Track B).
        </p>
      </section>
    </WorkspaceShell>
  );
}
