"use client";

import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { sanitizeAdminNextPath } from "@/lib/security/safe-href";

const inputClass =
  "mt-1.5 block min-h-12 w-full rounded-lg border border-white/10 bg-obsidian px-3.5 text-base text-white outline-none transition placeholder:text-white/25 focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:opacity-60 sm:text-sm";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const next = sanitizeAdminNextPath(rawNext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void adminJson<{ authenticated: boolean; configured: boolean }>("/api/admin/auth/session")
      .then((session) => {
        if (!session.configured) setUnavailable(true);
        if (session.authenticated) router.replace(next);
      })
      .catch(() => setUnavailable(true));
  }, [next, router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await adminJson("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.refresh();
      router.replace(next);
    } catch (err) {
      setPassword("");
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else {
        setError("Could not reach the server. Check your connection and try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-white/[0.06] bg-elevated p-6 shadow-2xl sm:p-8"
        >
          <div className="mb-6 flex justify-center">
            <HelaCodeLogo size="md" onDark priority />
          </div>
          <p className="text-center text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">
            HelaCode Admin
          </p>
          <h1 className="mt-2 text-center text-xl font-semibold text-white">Sign in</h1>
          <p className="mt-2 text-center text-sm text-white/50">
            {rawNext ? "Please sign in to continue." : "Authorised studio team members only."}
          </p>

          {unavailable ? (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[13px] text-amber-100"
            >
              Sign-in is temporarily unavailable. Please try again shortly.
            </p>
          ) : null}

          <div className="mt-6 space-y-4">
            <label className="block text-[12px] font-medium text-white/60">
              Email
              <input
                className={inputClass}
                type="email"
                name="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                required
                maxLength={254}
                disabled={submitting}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block text-[12px] font-medium text-white/60">
              Password
              <span className="relative mt-1.5 block">
                <input
                  className={`${inputClass} !mt-0 pr-12`}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  maxLength={256}
                  disabled={submitting}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-white/45 hover:text-white/80"
                >
                  {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                </button>
              </span>
            </label>
          </div>

          <div aria-live="polite" className="min-h-5">
            {error ? (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting || unavailable}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-maroon text-sm font-medium text-soft transition hover:bg-crimson disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[12px] text-white/35">
          <ShieldCheck size={14} aria-hidden />
          Secure session · signs out automatically after 1 hour
        </p>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
