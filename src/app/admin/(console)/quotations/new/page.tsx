"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, Select } from "@/admin/ui/fields";
import { formatLkr } from "@/lib/pricing/format";
import type { QuotationRecord } from "@/lib/quotations/types";

type ProjectOption = {
  id: string;
  reference: string;
  projectName: string;
  status: string;
  estimatedPrice: number | null;
  clientName: string;
  clientBusiness: string;
};

export default function NewQuotationPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<ProjectOption[]>("/api/admin/quotations?projects=1");
  const [projectId, setProjectId] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading) return <LoadingState label="Loading projects…" />;
  if (error || !data) return <ErrorState message={error || "Could not load projects."} onRetry={() => void reload()} />;

  const selected = data.find((item) => item.id === projectId);

  return (
    <div>
      <PageHeader
        title="New quotation"
        description="Pick a submitted client project. Defaults are filled from the brief and estimate."
      />
      <div className="max-w-xl space-y-5 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
        <Field label="Client project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">Select a project…</option>
            {data.map((project) => (
              <option key={project.id} value={project.id}>
                {project.reference} · {project.projectName} · {project.clientName}
              </option>
            ))}
          </Select>
        </Field>
        {selected ? (
          <p className="text-sm text-white/50">
            Estimate {selected.estimatedPrice ? formatLkr(selected.estimatedPrice) : "Custom quote"} ·{" "}
            {selected.clientBusiness || selected.clientName}
          </p>
        ) : null}
        {formError ? <p className="text-sm text-red-300">{formError}</p> : null}
        <AdminButton
          type="button"
          disabled={!projectId || busy}
          onClick={() => {
            setBusy(true);
            setFormError("");
            void adminJson<QuotationRecord>("/api/admin/quotations", {
              method: "POST",
              body: JSON.stringify({ projectId }),
            })
              .then((created) => router.push(`/admin/quotations/${created.id}`))
              .catch((err: unknown) => setFormError(err instanceof Error ? err.message : "Could not create."))
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Creating…" : "Create draft quotation"}
        </AdminButton>
      </div>
    </div>
  );
}
