import Link from "next/link";
import { SignInForm } from "@/components/sign-in-form";

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="mb-1 text-2xl font-bold text-[#3B3E95]">Sign in to AP Care</h1>
        <p className="mb-6 text-sm text-[#333333]">
          Use your synthetic sandbox credentials. Password managers and paste are supported (WCAG
          2.2 SC 3.3.8).
        </p>
        <SignInForm />
        <p className="mt-4 text-xs text-[#1D6F77]">
          <Link href="/" className="underline">
            Return to overview
          </Link>
        </p>
      </div>
    </main>
  );
}
