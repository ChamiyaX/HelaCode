"use client";

import { useParams } from "next/navigation";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { DemoForm } from "@/admin/ui/DemoForm";
import type { WebsiteDemo } from "@/types/content";

export default function EditDemoPage() {
  const params = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useAdminQuery<WebsiteDemo>(
    params.slug ? `/api/admin/demos/${params.slug}` : null,
  );

  if (loading) return <LoadingState label="Loading demo…" />;
  if (error || !data) return <ErrorState message={error || "Demo not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title={data.name} />
      <DemoForm initial={data} slug={params.slug} />
    </div>
  );
}
