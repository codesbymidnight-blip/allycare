import Link from "next/link";
import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { MetricCard, StepProgress } from "@/components/ui/states";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";
import { STUDENT_NAV } from "@/lib/synthetic-fixtures";

export default function StudentHomePage() {
  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Mobile-First 360px"
      description="View available institution-approved programmes, complete voluntary authorisations, book partner laboratory appointments, and track privacy-safe updates. You can only access your own authorised records."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <WorkspaceBootstrapView
        workspaceKey="student"
        emptyHint="No active programme actions yet. Check back after your institution opens onboarding."
      />

      <StepProgress
        steps={[
          { label: "Eligibility", state: "completed" },
          { label: "Authorisation", state: "current" },
          { label: "Payment", state: "upcoming" },
          { label: "Appointment", state: "upcoming" },
          { label: "Updates", state: "upcoming" }
        ]}
      />

      <section aria-label="Quick summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard label="Programme Status" value="1 Active" hint="PRG-SYN-2026-A (Synthetic)" badge="Open" />
        <MetricCard label="Authorisation" value="Pending" hint="Review privacy notice before booking." badge="Action Needed" badgeTone="purple" />
        <MetricCard label="Appointments" value="0 Booked" hint="Partner lab slots available after consent." badge="Next Step" badgeTone="teal" />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Select Programme", href: "/student/programmes", badge: "Step 1", desc: "Review eligibility and programme scope." },
          { title: "Profile & Consent", href: "/student/onboarding", badge: "Step 2", desc: "Verify profile and record voluntary authorisation." },
          { title: "Book Appointment", href: "/student/appointments", badge: "Step 3", desc: "Choose a partner lab collection window." },
          { title: "Updates & Support", href: "/student/updates", badge: "Private", desc: "Track status and file confidential inquiries." }
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="flex min-h-[112px] flex-col justify-between rounded-xl border border-[#DCE2EC] bg-white p-4 hover:border-[#3B3E95] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#272968]">{card.title}</h2>
              <StatusChip label={card.badge} tone="teal" />
            </div>
            <p className="mt-2 text-xs leading-5 text-[#333333]">{card.desc}</p>
          </Link>
        ))}
      </section>

      <PresumptivePositiveCard />
    </WorkspaceShell>
  );
}
