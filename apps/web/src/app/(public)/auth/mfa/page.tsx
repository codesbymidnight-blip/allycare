import Link from "next/link";
import { MfaForm } from "@/components/mfa-form";

export default function MfaVerificationPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="mb-1 text-2xl font-bold text-[#3B3E95]">Two-Step Verification</h1>
        <p className="mb-6 text-sm text-[#333333]">
          Privileged workspaces require a 6-digit authenticator code (RFC 6238 TOTP). Paste is
          allowed.
        </p>
        <MfaForm />
        <p className="mt-4 text-xs text-[#1D6F77]">
          <Link href="/auth/sign-in" className="underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
