"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, Select } from "@/admin/ui/fields";
import type { InvoiceProjectOption, InvoiceRecord } from "@/lib/invoices/types";

export default function NewProjectInvoicePage() {
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<{ projects: InvoiceProjectOption[] }>(
    "/api/admin/invoices?options=1",
  );
  const [projectId, setProjectId] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const selected = data?.projects.find((project) => project.id === projectId);

  if (loading) return <LoadingState label="Loading projects…" />;
  if (error || !data) return <ErrorState message={error || "Could not load projects."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title="Existing project invoice" description="Client and project details are copied onto the draft." />
      <div className="max-w-xl space-y-5 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
        <Field label="Project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">Select a project…</option>
            {data.projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.reference} · {project.projectName} · {project.clientName}
              </option>
            ))}
          </Select>
        </Field>
        {selected ? (
          <div className="space-y-1 text-sm text-white/55">
            <p>{selected.clientName}{selected.companyName ? ` · ${selected.companyName}` : ""}</p>
            <p>{selected.phone}{selected.email ? ` · ${selected.email}` : ""}</p>
            <p className="font-mono text-[12px] text-white/40">{selected.reference}</p>
          </div>
        ) : null}
        {formError ? <p className="text-sm text-red-300">{formError}</p> : null}
        <AdminButton
          type="button"
          disabled={!projectId || busy}
          onClick={() => {
            setBusy(true);
            setFormError("");
            void adminJson<InvoiceRecord>("/api/admin/invoices", {
              method: "POST",
              body: JSON.stringify({ invoiceType: "project", projectId }),
            })
              .then((created) => router.push(`/admin/invoices/${created.id}`))
              .catch((err: unknown) => setFormError(err instanceof Error ? err.message : "Could not create."))
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Creating…" : "Create draft invoice"}
        </AdminButton>
      </div>
    </div>
  );
}
