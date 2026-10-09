"use client";

import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { formatFileSize } from "@/lib/files/types";
import type { BucketReport, StorageReport } from "@/lib/storage/cleanup-plan";

const bucketLabels: Record<string, { title: string; note: string }> = {
  "project-files": { title: "Project files", note: "Private client uploads and studio files" },
  media: { title: "Website media", note: "Public portfolio, demo and profile images" },
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-white/40">{label}</p>
      <p className="mt-1 text-base font-semibold text-white">{value}</p>
    </div>
  );
}

function BucketCard({ bucket }: { bucket: BucketReport }) {
  const label = bucketLabels[bucket.bucket];
  const shown = bucket;
  return (
    <section className="rounded-xl border border-white/8 bg-elevated p-5">
      <h2 className="text-sm font-semibold text-white">{label?.title ?? bucket.bucket}</h2>
      <p className="mt-0.5 text-xs text-white/45">{label?.note}</p>
      {shown.error ? (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          Skipped for safety: {shown.error}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Objects" value={String(shown.objects)} />
          <Stat label="Total size" value={formatFileSize(shown.bytes)} />
          <Stat label="In use" value={String(shown.referenced)} />
          <Stat label="Unused" value={`${shown.orphans} · ${formatFileSize(shown.orphanBytes)}`} />
        </div>
      )}
      {shown.skippedRecent > 0 ? (
        <p className="mt-3 text-xs text-white/40">
          {shown.skippedRecent} recent unlinked file(s) kept during the grace period.
        </p>
      ) : null}
      {shown.truncated ? (
        <p className="mt-3 text-xs text-amber-300/80">Very large bucket: only part of it was scanned.</p>
      ) : null}
      {shown.orphanFiles.length ? (
        <ul className="mt-4 max-h-56 divide-y divide-white/6 overflow-y-auto rounded-lg border border-white/8 text-xs">
          {shown.orphanFiles.map((file) => (
            <li key={file.path} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 truncate text-white/75" title={file.path}>
                {file.path}
              </span>
              <span className="shrink-0 text-white/40">
                {formatFileSize(file.size)}
                {file.createdAt ? ` · ${formatDate(file.createdAt)}` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function AdminStoragePage() {
  const scan = useAdminQuery<StorageReport>("/api/admin/storage");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeBroken, setRemoveBroken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StorageReport | null>(null);

  if (scan.loading && !scan.data) return <LoadingState label="Scanning storage…" />;
  if (scan.error || !scan.data) {
    return <ErrorState message={scan.error || "Could not scan storage."} onRetry={() => void scan.reload()} />;
  }

  const report = scan.data;
  const totalOrphans = report.buckets.reduce((sum, item) => sum + item.orphans, 0);
  const totalOrphanBytes = report.buckets.reduce((sum, item) => sum + item.orphanBytes, 0);
  const hasWork = totalOrphans > 0 || (removeBroken && report.brokenRecords.length > 0);

  async function runCleanup() {
    setBusy(true);
    setError("");
    try {
      const done = await adminJson<StorageReport>("/api/admin/storage", {
        method: "POST",
        body: JSON.stringify({ removeBrokenRecords: removeBroken }),
      });
      setResult(done);
      setConfirmOpen(false);
      await scan.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cleanup failed.");
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  }

  const freed = result?.buckets.reduce((sum, item) => sum + item.freedBytes, 0) ?? 0;
  const deleted = result?.buckets.reduce((sum, item) => sum + item.deleted, 0) ?? 0;

  return (
    <div>
      <PageHeader
        title="Storage"
        description="Finds files in Supabase Storage that no project, answer or website page uses any more. Recent uploads are always kept, and a weekly job runs the same cleanup automatically."
        action={
          <>
            <AdminButton variant="ghost" onClick={() => void scan.reload()} disabled={scan.loading || busy}>
              {scan.loading ? "Scanning…" : "Re-scan"}
            </AdminButton>
            <AdminButton variant="danger" onClick={() => setConfirmOpen(true)} disabled={!hasWork || busy}>
              Clean up
            </AdminButton>
          </>
        }
      />

      {error ? <p className="mb-4 text-sm text-red-300">{error}</p> : null}
      {result ? (
        <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          Removed {deleted} unused file(s), freed {formatFileSize(freed)}
          {result.removedRecords ? `, and cleared ${result.removedRecords} broken record(s)` : ""}.
        </p>
      ) : null}

      <p className="mb-4 text-sm text-white/60">
        {totalOrphans
          ? `${totalOrphans} unused file(s) can be removed, freeing ${formatFileSize(totalOrphanBytes)}.`
          : "Nothing to clean up right now."}{" "}
        <span className="text-white/35">Scanned {formatDate(report.ranAt)}</span>
      </p>

      <div className="space-y-4">
        {report.buckets.map((bucket) => (
          <BucketCard key={bucket.bucket} bucket={bucket} />
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-white/8 bg-elevated p-5">
        <h2 className="text-sm font-semibold text-white">Broken file records</h2>
        <p className="mt-0.5 text-xs text-white/45">
          Project file entries whose file no longer exists in storage. They appear in the portal but cannot be downloaded.
        </p>
        {report.brokenRecords.length ? (
          <>
            <ul className="mt-4 max-h-56 divide-y divide-white/6 overflow-y-auto rounded-lg border border-white/8 text-xs">
              {report.brokenRecords.map((record) => (
                <li key={record.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="min-w-0 truncate text-white/75">{record.name}</span>
                  <span className="shrink-0 truncate text-white/40" title={record.storagePath}>
                    {record.storagePath}
                  </span>
                </li>
              ))}
            </ul>
            <label className="mt-4 flex items-center gap-2 text-xs text-white/70">
              <input type="checkbox" checked={removeBroken} onChange={(event) => setRemoveBroken(event.target.checked)} />
              Also remove these broken records when cleaning up
            </label>
          </>
        ) : (
          <p className="mt-4 text-xs text-white/50">None found.</p>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Clean up storage?"
        body={`This permanently deletes ${totalOrphans} unused file(s) (${formatFileSize(totalOrphanBytes)}). Files still used by a project or page are never touched.`}
        confirmLabel="Delete unused files"
        busy={busy}
        onConfirm={() => void runCleanup()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
