import { emptyPackage } from "@/admin/lib/defaults";
import { PageHeader } from "@/admin/ui/chrome";
import { PackageForm } from "@/admin/ui/PackageForm";

export default function NewPackagePage() {
  return (
    <div>
      <PageHeader title="Add package" />
      <PackageForm initial={emptyPackage()} />
    </div>
  );
}
