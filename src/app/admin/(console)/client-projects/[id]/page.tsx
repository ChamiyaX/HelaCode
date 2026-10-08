"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { formatLkr } from "@/lib/pricing/format";
import { managedProjectStatusLabels, type ManagedProjectStatus } from "@/lib/projects/statuses";
import { stageGuide, studioMoves } from "@/lib/projects/stage-guide";
import type { AdminProjectDetail } from "@/lib/projects/types";
import { quotationStatusLabels } from "@/lib/quotations/types";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-white/8 bg-elevated p-5">
      <h2 className="mb-4 text-sm font-semibold text-white">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-white/35">{label}</dt>
      <dd className="mt-1 text-sm text-white/85">{value || "—"}</dd>
    </div>
  );
}

function isKnownStatus(value: string): value is ManagedProjectStatus {
  return value in managedProjectStatusLabels;
}

export default function AdminClientProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, error, loading, reload, setData } = useAdminQuery<AdminProjectDetail>(
    params.id ? `/api/admin/client-projects/${params.id}` : null,
  );
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [milestone, setMilestone] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const prevDataId = useRef<string | undefined>(undefined);

  /* eslint-disable react-hooks/refs -- sync editable fields when data changes */
  if (data && data.id !== prevDataId.current) {
    prevDataId.current = data.id;
    setStatus(data.status);
    setProgress(data.progress);
    setMilestone(data.currentMilestone || data.journeyTitles[0] || "");
  }
  /* eslint-enable react-hooks/refs */

  if (loading) return <LoadingState label="Loading project…" />;
  if (error || !data) {
    return <ErrorState message={error || "Project not found."} onRetry={() => void reload()} />;
  }

  async function saveControls(patch: { status?: string; progress?: number; currentMilestone?: string; applySuggestedProgress?: boolean }) {
    if (!params.id) return;
    setSaving(true);
    setSaveError("");
    try {
      const updated = await adminJson<AdminProjectDetail>(`/api/admin/client-projects/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setData(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={data.reference}
        description={data.projectName}
        action={
          <Link href="/admin/client-projects" className="text-[13px] text-[#93c5fd]">
            Back to list
          </Link>
        }
      />

      <div className="mb-6 rounded-xl border border-white/8 bg-elevated p-5">
        <h2 className="mb-4 text-sm font-semibold text-white">Delivery controls</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <label className="block text-[12px] text-white/45">
            Status
            <select
              value={status}
              disabled={saving}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-obsidian px-3 py-2 text-[13px] text-white"
            >
              {data.assignableStatuses.map((value) => (
                <option key={value} value={value}>
                  {managedProjectStatusLabels[value as ManagedProjectStatus]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[12px] text-white/45">
            Progress ({progress}%)
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              disabled={saving}
              onChange={(event) => setProgress(Number(event.target.value))}
              className="mt-3 w-full"
            />
          </label>
          <label className="block text-[12px] text-white/45">
            Current milestone
            <select
              value={milestone}
              disabled={saving}
              onChange={(event) => setMilestone(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-obsidian px-3 py-2 text-[13px] text-white"
            >
              {data.journeyTitles.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <AdminButton
            disabled={saving}
            onClick={() => void saveControls({ status, progress, currentMilestone: milestone })}
          >
            {saving ? "Saving…" : "Save changes"}
          </AdminButton>
          <AdminButton
            variant="ghost"
            disabled={saving}
            onClick={() => void saveControls({ status, applySuggestedProgress: true })}
          >
            Status + suggested progress
          </AdminButton>
          {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
        </div>
        <p className="mt-3 text-[12px] text-white/40">
          {isKnownStatus(data.status) ? stageGuide[data.status].studio : "Set a delivery status to continue."}
          {" "}
          Status, progress, and milestones stay synced with the client portal. Paid advance and final
          payments also advance the workflow. Payments are never marked paid automatically.
        </p>
        {isKnownStatus(data.status) && studioMoves(data.status).length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {studioMoves(data.status).map((move) => (
              <AdminButton
                key={move.status}
                variant="ghost"
                disabled={saving}
                onClick={() => void saveControls({ status: move.status, applySuggestedProgress: true })}
              >
                {move.label}
              </AdminButton>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Client details">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={data.client?.name} />
            <Field label="Business" value={data.client?.business} />
            <Field label="Email" value={data.client?.email || data.email} />
            <Field label="Phone" value={data.client?.phone || data.phone} />
            <Field label="Project type" value={data.projectType} />
            <Field label="Submitted" value={data.submittedAt ? formatDate(data.submittedAt) : "—"} />
          </dl>
        </Section>

        <Section title="Pricing calculation">
          {data.pricing.lines.length === 0 ? (
            <p className="text-sm text-white/45">No matching pricing rules for these answers.</p>
          ) : (
            <ul className="space-y-2">
              {data.pricing.lines.map((line) => (
                <li key={line.ruleId} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-white/70">{line.label}</span>
                  <span className="tabular-nums text-white/85">
                    {line.custom || line.amount == null ? "Custom" : formatLkr(line.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-white/8 pt-3 text-sm">
            <p className="flex justify-between text-white/55">
              <span>Stored estimate</span>
              <span className="tabular-nums text-white">
                {data.estimatedPrice != null ? formatLkr(data.estimatedPrice) : "Custom quote"}
              </span>
            </p>
            <p className="mt-1 flex justify-between text-white/55">
              <span>Live recalculation</span>
              <span className="tabular-nums text-white">
                {data.pricing.isCustomQuote || data.pricing.total == null
                  ? "Custom quote"
                  : formatLkr(data.pricing.total)}
              </span>
            </p>
          </div>
        </Section>

        <Section title="Questionnaire answers">
          {data.answers.length === 0 ? (
            <p className="text-sm text-white/45">No answers stored.</p>
          ) : (
            <dl className="space-y-3">
              {data.answers.map((answer) => (
                <div key={answer.key}>
                  <dt className="text-[11px] uppercase tracking-wide text-white/35">{answer.label}</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm text-white/85">{answer.display}</dd>
                </div>
              ))}
            </dl>
          )}
        </Section>

        <Section title="Quotation">
          {data.quotations.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-white/45">No quotations yet.</p>
              <AdminButton href={`/admin/quotations/new?projectId=${data.id}`}>Create quotation</AdminButton>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.quotations.map((quote) => (
                <li key={quote.id} className="flex items-start justify-between gap-3 border-b border-white/6 pb-3 last:border-0">
                  <div>
                    <Link href={`/admin/quotations/${quote.id}`} className="font-mono text-sm text-white hover:underline">
                      {quote.number}
                    </Link>
                    <p className="mt-1 text-[12px] text-gold">{quotationStatusLabels[quote.status]}</p>
                  </div>
                  <p className="tabular-nums text-sm text-white/80">{formatLkr(quote.total)}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Payments">
          {data.payments.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-white/45">No payment records yet.</p>
              <AdminButton href={`/admin/payments/new?projectId=${data.id}`}>Record payment</AdminButton>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="space-y-3">
                {data.payments.map((payment) => (
                  <li key={payment.id} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <Link href={`/admin/payments/${payment.id}`} className="font-mono text-white hover:underline">
                        {payment.reference}
                      </Link>
                      <p className="text-[12px] text-white/40">
                        {payment.status.toUpperCase()}
                        {payment.paymentDate ? ` · ${payment.paymentDate}` : ""}
                      </p>
                    </div>
                    <p className="tabular-nums text-white/80">{formatLkr(payment.amount)}</p>
                  </li>
                ))}
              </ul>
              <AdminButton href={`/admin/payments/new?projectId=${data.id}`} variant="ghost">
                Record payment
              </AdminButton>
            </div>
          )}
        </Section>

        <Section title="Files">
          {data.files.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-white/45">No files uploaded.</p>
              <AdminButton href={`/admin/project-files`}>Open Project Files</AdminButton>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="space-y-2">
                {data.files.map((file) => (
                  <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="text-white/80">{file.name}</p>
                      <p className="text-[12px] text-white/40">
                        {file.category} · {file.uploadedBy} · {file.visibility}
                      </p>
                    </div>
                    <a
                      href={`/api/admin/project-files/${file.id}/download`}
                      className="text-[13px] text-[#93c5fd] hover:underline"
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
              <AdminButton href="/admin/project-files" variant="ghost">
                Manage Project Files
              </AdminButton>
            </div>
          )}
        </Section>

        <Section title="Messages">
          {data.messages.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-white/45">No messages yet.</p>
              <AdminButton href={`/admin/messages/${data.id}`}>Open conversation</AdminButton>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="max-h-80 space-y-3 overflow-y-auto">
                {data.messages.slice(-8).map((message) => (
                  <li key={message.id} className="rounded-lg border border-white/6 bg-obsidian/60 px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-white/35">
                      {message.authorRole}
                      {message.senderName ? ` · ${message.senderName}` : ""}
                      {message.kind ? ` · ${message.kind}` : ""}
                      {" · "}
                      {formatDate(message.createdAt)}
                      {!message.readAt && message.authorRole === "client" ? " · Unread" : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-white/85">{message.body}</p>
                  </li>
                ))}
              </ul>
              <AdminButton href={`/admin/messages/${data.id}`} variant="ghost">
                Open conversation
              </AdminButton>
            </div>
          )}
        </Section>

        <Section title="Milestones">
          {data.milestones.length === 0 ? (
            <p className="text-sm text-white/45">Milestones sync when status or progress is saved.</p>
          ) : (
            <ol className="space-y-2">
              {data.milestones.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white/80">{item.title}</span>
                  <span
                    className={
                      item.status === "done"
                        ? "text-emerald-300"
                        : item.status === "in_progress"
                          ? "text-gold"
                          : "text-white/35"
                    }
                  >
                    {item.status.replace("_", " ")}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section title="Activity history">
          {data.activity.length === 0 ? (
            <p className="text-sm text-white/45">No activity logged yet.</p>
          ) : (
            <ul className="max-h-96 space-y-3 overflow-y-auto">
              {data.activity.map((item) => (
                <li key={item.id} className="border-b border-white/6 pb-3 last:border-0">
                  <p className="text-[11px] uppercase tracking-wide text-white/35">
                    {item.actor} · {formatDate(item.createdAt)}
                  </p>
                  <p className="mt-1 text-sm text-white/85">{item.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
