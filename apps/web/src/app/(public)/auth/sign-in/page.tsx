import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="mb-1 text-2xl font-bold text-[#3B3E95]">Sign in to AP Care</h1>
        <p className="mb-6 text-sm text-[#333333]">
          Use your synthetic sandbox credentials. Password managers and paste are supported (WCAG
          2.2 SC 3.3.8).
        </p>
        <form className="space-y-4" action="/auth/mfa" method="get">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-[#333333]">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="syn.student@example.invalid"
              className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 text-sm text-[#333333]"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-[#333333]">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 text-sm text-[#333333]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-md bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968]"
          >
            Continue
          </button>
        </form>
        <p className="mt-4 text-xs text-[#1D6F77]">
          <Link href="/" className="underline">
            Return to overview
          </Link>
        </p>
      </div>
    </main>
  );
}
