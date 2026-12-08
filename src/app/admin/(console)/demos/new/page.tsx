import { emptyDemo } from "@/admin/lib/defaults";
import { PageHeader } from "@/admin/ui/chrome";
import { DemoForm } from "@/admin/ui/DemoForm";

export default function NewDemoPage() {
  return (
    <div>
      <PageHeader title="Add Demo" />
      <DemoForm initial={emptyDemo()} />
    </div>
  );
}
