import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Laboratory Portal — AP Care"
};

export default function LabDashboardPage() {
  return (
    <div className="flex min-h-[calc(100vh-36px)] flex-col md:flex-row">
      <aside className="w-full bg-[#272968] p-5 text-white md:w-64">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#54C1C9]">
          AP Care · Lab Portal
        </p>
        <p className="mt-1 text-sm font-medium text-white">Assigned Lab Workbench</p>
        <nav aria-label="Laboratory navigation" className="mt-6 space-y-2 text-sm">
          <p className="rounded bg-[#3B3E95] px-3 py-2 font-medium">Overview</p>
          <p className="px-3 py-1.5 text-slate-200">Intake &amp; Specimens (Phase 3)</p>
          <p className="px-3 py-1.5 text-slate-200">MLS Release Gate (Phase 3)</p>
          <p className="px-3 py-1.5 text-slate-200">Confirmatory Referrals (Phase 3)</p>
        </nav>
      </aside>
      <main className="flex-1 px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[#3B3E95]">Laboratory Workbench Overview</h1>
          <Link href="/" className="text-sm font-medium text-[#1D6F77] underline">
            Overview
          </Link>
        </div>
        <div className="rounded-lg border border-[#7A6FB8] bg-[#F5F0FA] p-4 text-sm text-[#6B3FA0]">
          Clinical boundary: Independent MLSCN-verified partner laboratories perform specimen
          collection, processing, validation, and release. Preliminary positives are strictly{" "}
          <strong>presumptive</strong> pending confirmatory testing.
        </div>
      </main>
    </div>
  );
}
