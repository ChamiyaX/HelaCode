"use client";

import { useParams } from "next/navigation";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { PackageForm } from "@/admin/ui/PackageForm";
import type { WebsitePackage } from "@/types/content";

export default function EditPackagePage() {
  const params = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useAdminQuery<WebsitePackage>(
    params.slug ? `/api/admin/packages/${params.slug}` : null,
  );

  if (loading) return <LoadingState label="Loading package…" />;
  if (error || !data) return <ErrorState message={error || "Package not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title={data.name} />
      <PackageForm initial={data} slug={params.slug} />
    </div>
  );
}
