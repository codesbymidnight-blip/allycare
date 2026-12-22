import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Student Portal — AP Care"
};

export default function StudentHomePage() {
  const steps = ["Verification", "Authorisation", "Payment", "Appointment", "Specimen", "Result"];
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D6F77]">
            Workspace 1 · Student Portal
          </p>
          <h1 className="text-2xl font-bold text-[#3B3E95]">My Screening Journey</h1>
        </div>
        <Link href="/" className="min-h-[44px] content-center text-sm font-medium text-[#1D6F77] underline">
          Overview
        </Link>
      </header>
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-base font-semibold text-[#272968]">Status Timeline (Synthetic Shell)</h2>
        <ol className="space-y-3">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center justify-between rounded-md bg-[#F4F7FB] px-3 py-2.5 text-sm">
              <span className="font-medium text-[#333333]">
                {i + 1}. {step}
              </span>
              <span className="text-xs font-semibold text-[#5E5399]">Pending Phase 2–3</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
