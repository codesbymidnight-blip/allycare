import Link from "next/link";

const WORKSPACE_LINKS = [
  { href: "/student/home", label: "Student Portal", boundary: "Own records only" },
  { href: "/lab/dashboard", label: "Laboratory Portal", boundary: "Assigned labs & MLS auth" },
  { href: "/institution/dashboard", label: "Institution Dashboard", boundary: "Aggregate by default" },
  { href: "/ops/dashboard", label: "AP Care Operations Console", boundary: "No blanket clinical read" },
  { href: "/qa/dashboard", label: "Quality & Audit Workspace", boundary: "Read/oversight remit" }
] as const;

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-[#1D6F77]">
            Ally Partners Platform
          </p>
          <h1 className="text-3xl font-bold text-[#3B3E95]">AP Care</h1>
          <p className="text-sm text-[#333333]">Coordinated Campus Healthcare</p>
        </div>
        <Link
          href="/auth/sign-in"
          className="inline-flex min-h-[44px] items-center rounded-md bg-[#3B3E95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#272968]"
        >
          Sign in
        </Link>
      </header>

      <section className="mb-10 rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-3 text-xl font-semibold text-[#272968]">What AP Care Is &amp; Is Not</h2>
        <p className="mb-4 text-sm leading-6 text-[#333333]">
          AP Care coordinates institution-approved healthcare and screening programmes across
          tertiary institutions, students, and independent MLSCN-verified laboratories. AP Care is
          not a laboratory, specimen collector, diagnostic authority, or automated disciplinary
          system. Preliminary immunoassay positives are strictly presumptive and require
          independent confirmatory testing.
        </p>
        <p className="text-xs text-[#5E5399]">
          Phase 1 Foundation Shell · Synthetic fixtures only · Live student data remains blocked
          until Gate B legal, clinical, and MLSCN sign-offs complete.
        </p>
      </section>

      <section aria-labelledby="workspaces-heading">
        <h2 id="workspaces-heading" className="mb-4 text-lg font-semibold text-[#272968]">
          Five Role-Specific Workspaces (Phase 1 Shells)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSPACE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[96px] flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition hover:border-[#3B3E95]"
            >
              <span className="font-semibold text-[#3B3E95]">{item.label}</span>
              <span className="text-xs text-[#1D6F77]">{item.boundary}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
