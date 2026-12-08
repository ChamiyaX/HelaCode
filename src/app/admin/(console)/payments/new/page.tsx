"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { PaymentForm } from "@/admin/ui/PaymentForm";
import type { PaymentProjectOption } from "@/lib/payments/types";

function NewPaymentInner() {
  const search = useSearchParams();
  const projectId = search.get("projectId") || "";
  const { data, error, loading, reload } = useAdminQuery<PaymentProjectOption[]>("/api/admin/payments?projects=1");

  if (loading) return <LoadingState label="Loading projects…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load projects."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Record Payment"
        description="Manual entry only. Reference numbers are assigned as HC-INV-YYYY-NNN. Bank credentials are never stored or shown to clients."
      />
      <PaymentForm projects={data} lockedProjectId={projectId || undefined} initial={{ projectId }} />
    </div>
  );
}

export default function NewPaymentPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      <NewPaymentInner />
    </Suspense>
  );
}
