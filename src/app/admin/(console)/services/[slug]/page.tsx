"use client";

import { useParams } from "next/navigation";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ServiceForm } from "@/admin/ui/ServiceForm";
import type { StudioService } from "@/types/content";

export default function EditServicePage() {
  const params = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useAdminQuery<StudioService>(
    params.slug ? `/api/admin/services/${params.slug}` : null,
  );

  if (loading) return <LoadingState label="Loading service…" />;
  if (error || !data) return <ErrorState message={error || "Service not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title={data.name} />
      <ServiceForm initial={data} slug={params.slug} />
    </div>
  );
}
