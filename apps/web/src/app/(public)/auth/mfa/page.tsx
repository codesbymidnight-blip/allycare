import Link from "next/link";

export default function MfaVerificationPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="mb-1 text-2xl font-bold text-[#3B3E95]">Two-Step Verification</h1>
        <p className="mb-6 text-sm text-[#333333]">
          Privileged workspaces require a 6-digit authenticator code (RFC 6238 TOTP). Paste is
          allowed.
        </p>
        <form className="space-y-4">
          <div>
            <label htmlFor="totp" className="mb-1 block text-sm font-medium text-[#333333]">
              6-digit verification code
            </label>
            <input
              id="totp"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              required
              placeholder="000000"
              className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 font-mono text-base tracking-widest text-[#333333]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-md bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968]"
          >
            Verify code
          </button>
        </form>
        <p className="mt-4 text-xs text-[#1D6F77]">
          <Link href="/auth/sign-in" className="underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
