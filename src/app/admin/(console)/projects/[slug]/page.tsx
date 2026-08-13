"use client";

import { useParams } from "next/navigation";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ProjectForm } from "@/admin/ui/ProjectForm";
import type { WebsiteProject } from "@/types/content";

export default function EditProjectPage() {
  const params = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useAdminQuery<WebsiteProject>(
    params.slug ? `/api/admin/projects/${params.slug}` : null,
  );

  if (loading) return <LoadingState label="Loading project…" />;
  if (error || !data) return <ErrorState message={error || "Project not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader title={data.title} description="Edit this work. Empty fields stay hidden on the public site." />
      <ProjectForm initial={data} slug={params.slug} />
    </div>
  );
}
