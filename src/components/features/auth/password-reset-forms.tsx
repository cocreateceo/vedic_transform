"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

const input =
  "w-full rounded-xl border-2 border-amber-200 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-500 focus:border-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-700/20";
const primary =
  "w-full rounded-xl bg-gradient-to-r from-orange-700 to-amber-700 py-3 font-medium text-white transition-all hover:from-orange-800 hover:to-amber-800 disabled:cursor-not-allowed disabled:opacity-60";

function Shell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FFF9F0] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-amber-100 bg-white p-8 shadow-xl shadow-amber-900/5">
        <Link href="/" className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a3917]">
          10X Vedic
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mt-1 text-sm text-gray-600">{intro}</p>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}

function errorText(e: unknown, fallback: string): string {
  if (e instanceof ApiError && e.body && typeof e.body === "object" && "error" in e.body) {
    return String((e.body as { error: unknown }).error);
  }
  return fallback;
}

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "").trim();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/auth/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setSentTo(email);
    } catch (err) {
      setError(errorText(err, "We couldn't send the email just now. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Shell title="Check your email" intro="If an account uses that address, a reset link is on its way.">
        <div role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-gray-800">
          We sent it to <strong>{sentTo}</strong>. The link works for one hour. If you don&apos;t see it
          in a few minutes, check your spam folder. If you sign in with Google, use
          &ldquo;Continue with Google&rdquo; instead.
        </div>
        <Link href="/login/" className="mt-6 block text-center text-sm font-medium text-[#8a3917] underline">
          Back to sign in
        </Link>
      </Shell>
    );
  }

  return (
    <Shell title="Forgot your password?" intro="Enter the email you signed up with and we'll send you a link to choose a new one.">
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        <div>
          <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium text-gray-700">
            Email
          </label>
          <input id="forgot-email" name="email" type="email" required autoComplete="email" className={input} />
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Sending…" : "Email me a reset link"}
        </button>
        <Link href="/login/" className="block text-center text-sm font-medium text-[#8a3917] underline">
          Back to sign in
        </Link>
      </form>
    </Shell>
  );
}

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") || "";
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (!token) {
    return (
      <Shell title="This link is incomplete" intro="Open the link from your email again, or ask for a new one.">
        <Link href="/forgot-password/" className={`${primary} block text-center`}>
          Send a new reset link
        </Link>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title="Password changed" intro="You can sign in with your new password now.">
        <Link href="/login/" className={`${primary} block text-center`}>
          Sign in
        </Link>
      </Shell>
    );
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password") || "");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== String(data.get("confirm") || "")) return setError("The two passwords don't match.");
    setBusy(true);
    setError("");
    try {
      await apiFetch("/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) });
      setDone(true);
    } catch (err) {
      setError(errorText(err, "We couldn't change your password. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Choose a new password" intro="At least 8 characters.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="reset-password" className="mb-1.5 block text-sm font-medium text-gray-700">
            New password
          </label>
          <input id="reset-password" name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-medium text-gray-700">
            Confirm new password
          </label>
          <input id="reset-confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className={input} />
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
            {/expired|already used/.test(error) && (
              <Link href="/forgot-password/" className="ml-1 font-medium underline">
                Send a new link
              </Link>
            )}
          </div>
        )}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Saving…" : "Save new password"}
        </button>
      </form>
    </Shell>
  );
}
