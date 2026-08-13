"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { TextInput } from "@/admin/ui/fields";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/admin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void adminJson<{ authenticated: boolean; configured: boolean }>("/api/admin/auth/session")
      .then((session) => {
        setConfigured(session.configured);
        if (session.authenticated) router.replace(next.startsWith("/admin") ? next : "/admin");
      })
      .catch(() => {
        setConfigured(false);
      });
  }, [next, router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await adminJson("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.refresh();
      router.replace(next.startsWith("/admin") ? next : "/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center px-4 py-16">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm rounded-2xl border border-white/[0.06] bg-elevated p-6 shadow-2xl"
      >
        <div className="mb-5">
          <HelaCodeLogo size="md" onDark />
        </div>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">HelaCode CMS</p>
        <h1 className="mt-2 text-xl font-semibold text-white">Sign in</h1>
        <p className="mt-2 text-sm text-white/50">
          Sign in with your Supabase admin user. Passwords never live in the frontend. Only rows in
          admin_users can open the CMS.
        </p>

        {configured === false ? (
          <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[13px] text-amber-100">
            Authentication is not configured. Copy <code>.env.example</code> to{" "}
            <code>.env.local</code>, paste your Supabase Project URL, anon key, and
            service_role key, then restart the dev server.
          </p>
        ) : null}

        <div className="mt-5 space-y-3">
          <label className="block text-[12px] text-white/55">
            Email
            <TextInput
              className="mt-1.5"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-[12px] text-white/55">
            Password
            <TextInput
              className="mt-1.5"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>

        {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

        <button
          type="submit"
          disabled={submitting || configured === false}
          className="mt-5 w-full rounded-lg bg-maroon py-2.5 text-sm font-medium text-soft hover:bg-crimson disabled:opacity-50"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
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
