"use client";

import { useParams, useRouter } from "next/navigation";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import {
  formToPayload,
  PricingRuleForm,
  pricingRuleToForm,
} from "@/admin/ui/PricingRuleForm";
import type { PricingRule } from "@/lib/pricing/types";

export default function EditPricingRulePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<PricingRule>(
    params.id ? `/api/admin/pricing/${params.id}` : null,
  );

  if (loading) return <LoadingState label="Loading pricing rule…" />;
  if (error || !data) return <ErrorState message={error || "Rule not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title={data.name}
        description="Edit price or conditions. Currency is LKR (Rs.). Changes affect future customer estimates immediately — no code change required."
      />
      <div className="max-w-3xl rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
        <PricingRuleForm
          initial={pricingRuleToForm(data)}
          submitLabel="Save pricing rule"
          onSubmit={async (form) => {
            await adminJson(`/api/admin/pricing/${params.id}`, {
              method: "PUT",
              body: JSON.stringify(formToPayload(form)),
            });
            router.push("/admin/pricing");
          }}
        />
      </div>
    </div>
  );
}
