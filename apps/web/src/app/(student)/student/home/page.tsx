import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";

const JOURNEY_STEPS = [
  { step: "1. Eligibility", detail: "Confirm institution cohort enrolment and programme scope.", status: "Actionable" },
  { step: "2. Authorisation", detail: "Review privacy notice and record voluntary authorisation.", status: "Required" },
  { step: "3. Payment", detail: "Hosted checkout receipt verified server-to-server (zero raw card storage).", status: "Hosted PSP" },
  { step: "4. Appointment", detail: "Select an available partner laboratory collection window.", status: "Scheduled" },
  { step: "5. Updates & Support", detail: "Receive privacy-safe alerts and raise confidential inquiries.", status: "Private" }
] as const;

export default function StudentHomePage() {
  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Mobile-First 360px"
      description="View available institution-approved programmes, complete required authorisations, book partner laboratory appointments, and track privacy-safe updates. You can only access your own authorised records."
      mobileBottomNav
      navItems={[
        { label: "Home", href: "/student/home" },
        { label: "Support", href: "/student/home#support" },
        { label: "Updates", href: "/student/home#updates" }
      ]}
    >
      <WorkspaceBootstrapView
        workspaceKey="student"
        emptyHint="No active programme actions yet. Check back after your institution opens onboarding."
      />

      <section aria-label="Programme journey checklist" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {JOURNEY_STEPS.map((item) => (
          <article key={item.step} className="rounded-xl border border-[#DCE2EC] bg-white p-4 shadow-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#272968]">{item.step}</h2>
              <StatusChip label={item.status} tone="teal" />
            </div>
            <p className="text-sm leading-6 text-[#333333]">{item.detail}</p>
          </article>
        ))}
      </section>

      <PresumptivePositiveCard />

      <section id="updates" className="rounded-xl border border-[#DCE2EC] bg-white p-4">
        <h2 className="text-sm font-semibold text-[#272968]">Privacy-Safe Communications</h2>
        <p className="mt-1 text-sm text-[#333333]">
          SMS and email alerts never include clinical results, analyte names, or authentication tokens. Sign in to view protected updates.
        </p>
      </section>
    </WorkspaceShell>
  );
}
