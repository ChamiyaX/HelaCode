"use client";

import { CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton } from "@/admin/ui/chrome";
import { Field, TextInput } from "@/admin/ui/fields";

type Activity = {
  id: number;
  createdAt: string;
  kind: "password" | "mfa";
  success: boolean;
  email: string;
  ip: string;
  userAgent: string;
  reason: string;
};

type SecurityPayload = {
  twoFactor: { enabled: boolean; factorId: string | null; enabledAt: string | null };
  hiddenEntrance: boolean;
  activity: Activity[] | null;
};

type Enrollment = { factorId: string; qrCode: string; secret: string };

function message(err: unknown) {
  return err instanceof AdminApiError || err instanceof Error ? err.message : "Something went wrong.";
}

function describe(item: Activity) {
  if (item.kind === "mfa") return item.success ? "Two-factor code accepted" : "Wrong two-factor code";
  if (!item.success) return item.reason === "not_admin" ? "Not an admin account" : "Wrong email or password";
  return item.reason === "awaiting_2fa" ? "Password accepted, code requested" : "Signed in";
}

function shortDevice(userAgent: string) {
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(userAgent)
    ? "Windows"
    : /Android/.test(userAgent)
      ? "Android"
      : /iPhone|iPad/.test(userAgent)
        ? "iOS"
        : /Mac OS X/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}

export function SecurityPanel() {
  const { data, error, loading, reload } = useAdminQuery<SecurityPayload>("/api/admin/security");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [disabling, setDisabling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await task();
    } catch (err) {
      setActionError(message(err));
    } finally {
      setBusy(false);
    }
  }

  const startEnroll = () =>
    run(async () => {
      const result = await adminJson<Enrollment>("/api/admin/security", {
        method: "POST",
        body: JSON.stringify({ action: "enroll" }),
      });
      setEnrollment(result);
      setCode("");
    });

  const confirmEnroll = (event: React.FormEvent) => {
    event.preventDefault();
    if (!enrollment) return;
    void run(async () => {
      await adminJson("/api/admin/security", {
        method: "POST",
        body: JSON.stringify({ action: "verify", factorId: enrollment.factorId, code }),
      });
      setEnrollment(null);
      setCode("");
      setNotice("Two-factor authentication is on. You will be asked for a code at every sign-in.");
      reload();
    });
  };

  const confirmDisable = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await adminJson("/api/admin/security", { method: "DELETE", body: JSON.stringify({ code }) });
      setDisabling(false);
      setCode("");
      setNotice("Two-factor authentication is off.");
      reload();
    });
  };

  const codeInput = (
    <TextInput
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      maxLength={6}
      required
      placeholder="123456"
      value={code}
      onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
    />
  );

  return (
    <section className="mb-8">
      <h2 className="text-sm font-semibold text-white">Security</h2>
      <p className="mt-1 text-sm text-white/45">Protect the admin sign-in and review recent sign-in activity.</p>

      {loading ? <p className="mt-4 text-sm text-white/45">Loading security settings…</p> : null}
      {error ? <p className="mt-4 text-sm text-red-300">{error}</p> : null}

      {data ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <div className="rounded-xl border border-white/8 bg-elevated p-5">
            <div className="flex items-start gap-3">
              {data.twoFactor.enabled ? (
                <ShieldCheck className="mt-0.5 shrink-0 text-emerald-300" size={20} aria-hidden />
              ) : (
                <ShieldAlert className="mt-0.5 shrink-0 text-amber-200" size={20} aria-hidden />
              )}
              <div>
                <p className="text-sm font-medium text-white">Two-factor authentication</p>
                <p className="mt-1 text-sm text-white/50">
                  {data.twoFactor.enabled
                    ? "On. Signing in needs your password and a code from your authenticator app."
                    : "Off. Anyone with your password can sign in. Turn it on with Google Authenticator, Microsoft Authenticator, 1Password or Authy."}
                </p>
              </div>
            </div>

            {!data.twoFactor.enabled && !enrollment ? (
              <div className="mt-4">
                <AdminButton onClick={() => void startEnroll()} disabled={busy}>
                  {busy ? "Preparing…" : "Turn on two-factor"}
                </AdminButton>
              </div>
            ) : null}

            {enrollment ? (
              <form onSubmit={confirmEnroll} className="mt-4 grid gap-4">
                <ol className="list-decimal space-y-1 pl-5 text-sm text-white/60">
                  <li>Scan this QR code with your authenticator app.</li>
                  <li>Enter the 6-digit code the app shows.</li>
                </ol>
                {/* eslint-disable-next-line @next/next/no-img-element -- Supabase returns the QR as an SVG data URI. */}
                <img
                  src={enrollment.qrCode}
                  alt="QR code for your authenticator app"
                  width={180}
                  height={180}
                  className="rounded-lg bg-white p-2"
                />
                <p className="text-[12px] text-white/45">
                  Can&rsquo;t scan? Enter this key manually:{" "}
                  <code className="break-all rounded bg-white/5 px-1.5 py-0.5 text-white/80">{enrollment.secret}</code>
                </p>
                <Field label="Code from the app">{codeInput}</Field>
                <div className="flex flex-wrap gap-2">
                  <AdminButton type="submit" disabled={busy || code.length !== 6}>
                    {busy ? "Checking…" : "Confirm and turn on"}
                  </AdminButton>
                  <AdminButton variant="ghost" onClick={() => setEnrollment(null)} disabled={busy}>
                    Cancel
                  </AdminButton>
                </div>
              </form>
            ) : null}

            {data.twoFactor.enabled && !disabling ? (
              <div className="mt-4">
                <AdminButton variant="ghost" onClick={() => setDisabling(true)}>
                  Turn off two-factor
                </AdminButton>
              </div>
            ) : null}

            {data.twoFactor.enabled && disabling ? (
              <form onSubmit={confirmDisable} className="mt-4 grid gap-3">
                <Field label="Enter a current code to confirm">{codeInput}</Field>
                <div className="flex flex-wrap gap-2">
                  <AdminButton type="submit" variant="danger" disabled={busy || code.length !== 6}>
                    {busy ? "Turning off…" : "Turn off"}
                  </AdminButton>
                  <AdminButton variant="ghost" onClick={() => setDisabling(false)} disabled={busy}>
                    Cancel
                  </AdminButton>
                </div>
              </form>
            ) : null}

            {actionError ? <p className="mt-3 text-sm text-red-300">{actionError}</p> : null}
            {notice ? (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-300">
                <CheckCircle2 size={15} aria-hidden />
                {notice}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-white/8 bg-elevated p-5">
            <p className="text-sm font-medium text-white">Hidden admin entrance</p>
            <p className="mt-1 text-sm text-white/50">
              {data.hiddenEntrance
                ? "On. The admin area answers “page not found” to anyone who has not opened your secret entry link on this device."
                : "Off. Set ADMIN_ENTRY_KEY on the server to hide the admin area from the public."}
            </p>
            <p className={`mt-3 text-[13px] ${data.hiddenEntrance ? "text-emerald-300" : "text-amber-200"}`}>
              {data.hiddenEntrance ? "Protected" : "Not configured"}
            </p>
          </div>

          <div className="rounded-xl border border-white/8 bg-elevated p-5 xl:col-span-2">
            <p className="text-sm font-medium text-white">Recent sign-in activity</p>
            {data.activity === null ? (
              <p className="mt-2 text-sm text-amber-200">
                Activity log unavailable. Apply the latest Supabase migration and set SUPABASE_SERVICE_ROLE_KEY.
              </p>
            ) : data.activity.length === 0 ? (
              <p className="mt-2 text-sm text-white/45">No sign-in attempts recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="text-white/40">
                    <tr>
                      <th className="py-2 pr-4 font-medium">When</th>
                      <th className="py-2 pr-4 font-medium">Result</th>
                      <th className="py-2 pr-4 font-medium">Account</th>
                      <th className="py-2 pr-4 font-medium">IP</th>
                      <th className="py-2 font-medium">Device</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-white/70">
                    {data.activity.map((item) => (
                      <tr key={item.id}>
                        <td className="whitespace-nowrap py-2 pr-4">{new Date(item.createdAt).toLocaleString()}</td>
                        <td className={`py-2 pr-4 ${item.success ? "text-emerald-300" : "text-red-300"}`}>
                          {describe(item)}
                        </td>
                        <td className="py-2 pr-4">{item.email || "—"}</td>
                        <td className="py-2 pr-4 font-mono text-[12px]">{item.ip || "—"}</td>
                        <td className="py-2">{shortDevice(item.userAgent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
