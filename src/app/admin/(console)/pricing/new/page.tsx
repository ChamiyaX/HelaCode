"use client";

import { useRouter } from "next/navigation";
import { adminJson } from "@/admin/lib/client";
import { PageHeader } from "@/admin/ui/chrome";
import {
  emptyPricingRuleForm,
  formToPayload,
  PricingRuleForm,
} from "@/admin/ui/PricingRuleForm";

export default function NewPricingRulePage() {
  const router = useRouter();

  return (
    <div>
      <PageHeader
        title="Add Pricing Rule"
        description="Name, category, rule type, price (LKR / Rs.), condition, active, and display order. Saves to Supabase and updates future estimates immediately."
      />
      <div className="max-w-3xl rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
        <PricingRuleForm
          initial={emptyPricingRuleForm()}
          includeCode
          submitLabel="Create pricing rule"
          onSubmit={async (form) => {
            const created = await adminJson<{ id: string }>("/api/admin/pricing", {
              method: "POST",
              body: JSON.stringify(formToPayload(form, { includeCode: true })),
            });
            router.push(`/admin/pricing/${created.id}`);
          }}
        />
      </div>
    </div>
  );
}
