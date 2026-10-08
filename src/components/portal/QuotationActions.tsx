"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { PortalQuotation } from "@/server/quotations/store";

export function QuotationActions({ quotation }: { quotation: PortalQuotation }) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [showChanges, setShowChanges] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  const actionable = ["sent", "viewed", "change_requested"].includes(quotation.status);

  async function accept() {
    setError("");
    setNotice("");
    if (!agreed) {
      setError("Confirm that you have reviewed and agree to the quotation and project scope.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/portal/quotations/${quotation.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ agreed: true }),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Could not accept the quotation.");
        return;
      }
      setNotice("Quotation accepted. Thank you — HelaCode will continue from here.");
      router.refresh();
    } catch {
      setError("The connection dropped. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function requestChanges() {
    setError("");
    setNotice("");
    if (message.trim().length < 8) {
      setError("Please describe the changes you need (at least a short sentence).");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/portal/quotations/${quotation.id}/changes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ message }),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Could not send the change request.");
        return;
      }
      setNotice("Your change request was sent to HelaCode.");
      setShowChanges(false);
      setMessage("");
      router.refresh();
    } catch {
      setError("The connection dropped. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (quotation.status === "accepted") {
    return (
      <div className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-5 py-4">
        <p className="text-sm text-emerald-200">
          You accepted this quotation
          {quotation.acceptedAt
            ? ` on ${new Date(quotation.acceptedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`
            : ""}
          .
        </p>
        <a
          href={`/api/portal/quotations/${quotation.id}/pdf`}
          className="inline-flex min-h-11 items-center rounded-full border border-emerald-400/30 px-5 text-sm text-emerald-100 transition hover:bg-emerald-500/15"
        >
          Download PDF
        </a>
      </div>
    );
  }

  if (!actionable) {
    return (
      <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
        <p className="text-sm text-cool">
          This quotation is {quotation.status.replaceAll("_", " ")} and cannot be accepted here.
        </p>
        <a
          href={`/api/portal/quotations/${quotation.id}/pdf`}
          className="inline-flex min-h-11 items-center rounded-full border border-white/12 px-5 text-sm text-soft transition hover:border-gold/40 hover:text-gold"
        >
          Download PDF
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-elevated/50 p-5 sm:p-6">
      <label className="flex items-start gap-3 text-sm text-cool">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-white/20 bg-obsidian accent-maroon"
        />
        <span>I have reviewed and agree to the quotation and project scope.</span>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button type="button" className="w-full sm:w-auto" onClick={() => void accept()} disabled={pending}>
          Accept Quotation
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => setShowChanges((value) => !value)}
          disabled={pending}
        >
          Request Changes
        </Button>
        <a
          href={`/api/portal/quotations/${quotation.id}/pdf`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-white/10 px-6 text-sm text-soft transition hover:border-gold/30 hover:text-gold sm:w-auto"
        >
          Download PDF
        </a>
      </div>

      {showChanges ? (
        <div className="space-y-3 border-t border-white/[0.06] pt-4">
          <label className="block text-sm text-cool">
            Please describe the changes you require.
            <textarea
              className="mt-2 min-h-28 w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-soft outline-none focus:border-gold"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Pages, features, timeline, or pricing notes…"
            />
          </label>
          <Button type="button" variant="secondary" onClick={() => void requestChanges()} disabled={pending}>
            Send change request
          </Button>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-sm text-emerald-300">{notice}</p> : null}
    </div>
  );
}
