import { emptyProject } from "@/admin/lib/defaults";
import { PageHeader } from "@/admin/ui/chrome";
import { ProjectForm } from "@/admin/ui/ProjectForm";

export default function NewProjectPage() {
  return (
    <div>
      <PageHeader title="Add Portfolio Work" description="Add a portfolio item. Leave fields blank until the real project is ready." />
      <ProjectForm initial={emptyProject()} />
    </div>
  );
}
