"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  apiGet,
  apiPost,
  WORKSPACE_HOME_BY_ROLE
} from "@/lib/api-client";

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
      await apiPost("/api/v1/auth/mfa/verify", { code: code.trim() });
      setCode("");

      const me = await apiGet<{ activeRole?: string }>("/api/v1/auth/me");
      router.push(WORKSPACE_HOME_BY_ROLE[me.activeRole ?? ""] ?? "/institution/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setErrorMessage(err.detail || "Verification code was invalid or expired.");
      } else if (err instanceof ApiError) {
        setErrorMessage(err.detail);
      } else {
        setErrorMessage("Unable to reach the verification service. Please try again.");
      }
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
