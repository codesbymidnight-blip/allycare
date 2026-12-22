"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

const WORKSPACE_HOME_BY_ROLE: Readonly<Record<string, string>> = {
  STUDENT: "/student/home",
  LAB_RECEPTION: "/lab/dashboard",
  LAB_SCIENTIST_MLS: "/lab/dashboard",
  LAB_DIRECTOR_AUTH: "/lab/dashboard",
  UNI_PROG_ADMIN: "/institution/dashboard",
  UNI_FINANCE_OBSERVER: "/institution/dashboard",
  UNI_CLINICAL_AUTH_VIEWER: "/institution/dashboard",
  OPS_SUPPORT: "/ops/dashboard",
  OPS_ONBOARDING: "/ops/dashboard",
  OPS_FINANCE: "/ops/dashboard",
  OPS_SUPER_ADMIN: "/ops/dashboard",
  QA_AUDITOR: "/qa/dashboard"
};

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

export function MfaForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const csrfToken = readCookie("ap_care_csrf");
      const response = await fetch(`${API_BASE}/api/v1/auth/mfa/verify`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify({ code: code.trim() })
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        setErrorMessage(body?.message ?? "Verification code was invalid or expired.");
        return;
      }

      setCode("");
      const meRes = await fetch(`${API_BASE}/api/v1/auth/me`, {
        method: "GET",
        credentials: "include"
      });
      if (!meRes.ok) {
        router.push("/auth/sign-in");
        return;
      }
      const me = (await meRes.json()) as { activeRole?: string };
      router.push(WORKSPACE_HOME_BY_ROLE[me.activeRole ?? ""] ?? "/institution/dashboard");
    } catch {
      setErrorMessage("Unable to reach the verification service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" method="post" action="/auth/mfa" onSubmit={handleSubmit}>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-md border border-[#6B3FA0] bg-[#F4F0FA] px-3 py-2 text-sm text-[#4A2673]"
        >
          {errorMessage}
        </div>
      ) : null}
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
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="000000"
          className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 font-mono text-base tracking-widest text-[#333333]"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] w-full rounded-md bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] disabled:opacity-60"
      >
        {submitting ? "Verifying..." : "Verify code"}
      </button>
    </form>
  );
}
