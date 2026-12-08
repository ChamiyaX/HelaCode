import { emptyService } from "@/admin/lib/defaults";
import { PageHeader } from "@/admin/ui/chrome";
import { ServiceForm } from "@/admin/ui/ServiceForm";

export default function NewServicePage() {
  return (
    <div>
      <PageHeader title="Add Service" />
      <ServiceForm initial={emptyService()} />
    </div>
  );
}
