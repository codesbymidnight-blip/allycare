import Link from "next/link";
import { StatusChip } from "@/components/status-chip";
import { MetricCard, SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LAB_NAV } from "@/lib/synthetic-fixtures";

export default function LabDashboardPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Assigned Work Only"
      description="Partner laboratories retain clinical responsibility for specimen collection, chain-of-custody, testing, professional validation, and release of results. Access is strictly scoped to assigned institutions and programmes."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />

      <WorkspaceBootstrapView
        workspaceKey="lab"
        emptyHint="No assigned screening orders in your queue right now."
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Arrival Queue" value="3" hint="Synthetic check-ins scheduled today" badge="Reception" />
        <MetricCard label="Active Specimens" value="2" hint="1 collected, 1 in confirmatory transit" badge="CoC" badgeTone="purple" />
        <MetricCard label="Pending MLS Review" value="1" hint="Dual-control required" badge="Review" badgeTone="presumptive" />
        <MetricCard label="Confirmatory Referrals" value="1" hint="GC-MS / LC-MS/MS reference lab" badge="Tracked" badgeTone="teal" />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {[
          { title: "Arrival Check-In Queue", href: "/lab/check-in", badge: "Reception", desc: "Verify student identity and booking pass before intake." },
          { title: "Specimen Custody (CoC)", href: "/lab/specimens", badge: "Append-Only", desc: "Manage pseudonymised IDs, handoffs, rejections & recollections." },
          { title: "Draft Results & MLS Authorisation", href: "/lab/results", badge: "Dual-Control", desc: "Enter preliminary outcomes and execute MLS review queues." },
          { title: "Confirmatory Referrals", href: "/lab/referrals", badge: "Reference Lab", desc: "Track presumptive positives referred for GC-MS / LC-MS/MS confirmation." }
        ].map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="rounded-xl border border-[#DCE2EC] bg-white p-5 hover:border-[#3B3E95] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#272968]">{q.title}</h2>
              <StatusChip label={q.badge} tone="purple" />
            </div>
            <p className="text-sm leading-6 text-[#333333]">{q.desc}</p>
          </Link>
        ))}
      </section>
    </WorkspaceShell>
  );
}
