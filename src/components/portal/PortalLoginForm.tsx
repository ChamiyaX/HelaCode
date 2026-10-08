"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";

export function PortalLoginForm() {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, phone, accessCode }),
        credentials: "same-origin",
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Those details could not be verified.");
        return;
      }
      router.replace("/portal/project");
      router.refresh();
    } catch {
      setError("The connection dropped. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-gold">Client access</p>
      <Heading as="h1" size="lg" className="mt-4">
        Welcome back
      </Heading>
      <p className="mt-4 text-base leading-relaxed text-cool">
        Sign in with your Project Reference, phone number, and portal access code from your submission confirmation.
      </p>

      <form onSubmit={(event) => void onSubmit(event)} className="mt-10 max-w-md space-y-7">
        <label className="block">
          <span className="text-sm text-cool">Project Reference</span>
          <input
            className="mt-2 min-h-12 w-full border-0 border-b border-white/10 bg-transparent py-3 font-mono text-base tracking-wide text-soft outline-none placeholder:text-muted focus:border-gold"
            value={reference}
            onChange={(event) => setReference(event.target.value.toUpperCase())}
            placeholder="HC-2026-015"
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            required
          />
        </label>

        <label className="block">
          <span className="text-sm text-cool">Phone Number</span>
          <input
            className="mt-2 min-h-12 w-full border-0 border-b border-white/10 bg-transparent py-3 text-base text-soft outline-none placeholder:text-muted focus:border-gold"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0771234567"
            inputMode="tel"
            autoComplete="tel"
            required
          />
        </label>

        <label className="block">
          <span className="text-sm text-cool">Portal Access Code</span>
          <input
            className="mt-2 min-h-12 w-full border-0 border-b border-white/10 bg-transparent py-3 font-mono text-base tracking-[0.18em] text-soft outline-none placeholder:text-muted focus:border-gold"
            value={accessCode}
            onChange={(event) => setAccessCode(event.target.value.toUpperCase())}
            placeholder="Shown once after you submit"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </label>

        {error ? (
          <p className="text-sm text-red-300" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Checking…" : "Access Client Portal"}
        </Button>
      </form>
    </div>
  );
}
