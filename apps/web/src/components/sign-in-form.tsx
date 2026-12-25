"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  apiPost,
  WORKSPACE_HOME_BY_ROLE
} from "@/lib/api-client";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const data = await apiPost<{
        user?: { activeRole?: string; mfaRequired?: boolean; mfaVerified?: boolean };
      }>("/api/v1/auth/login", { email, password });

      setPassword("");

      if (data.user?.mfaRequired && !data.user.mfaVerified) {
        router.push("/auth/mfa");
        return;
      }
      const nextPath = WORKSPACE_HOME_BY_ROLE[data.user?.activeRole ?? ""] ?? "/student/home";
      router.push(nextPath);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.detail || "Email or password was not recognised.");
      } else {
        setErrorMessage("Unable to reach the authentication service. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" method="post" action="/auth/sign-in" onSubmit={handleSubmit}>
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-md border border-[#6B3FA0] bg-[#F4F0FA] px-3 py-2 text-sm text-[#4A2673]"
        >
          {errorMessage}
        </div>
      ) : null}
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="syn.student.a@example.invalid"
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
          maxLength={128}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 text-sm text-[#333333]"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] w-full rounded-md bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] disabled:opacity-60"
      >
        {submitting ? "Signing in..." : "Continue"}
      </button>
    </form>
  );
}
