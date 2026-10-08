import { pricingCategoryLabels, pricingRuleTypeLabels } from "@/lib/pricing/categories";
import type { PricingRule, ProjectEstimate } from "@/lib/pricing/types";

export function formatLkr(amount: number | null | undefined) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "Custom quote";
  return `Rs. ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(amount)}`;
}

/** Admin tables: Rs. 35,000 · LKR */
export function formatAdminPrice(amount: number | null | undefined, ruleKind?: string) {
  if (ruleKind === "custom" || amount === null || amount === undefined) return "Custom quote";
  return `${formatLkr(amount)} · LKR`;
}

export function formatEstimateTotal(estimate: ProjectEstimate) {
  if (!estimate.hasEstimate) return "Select a project type";
  if (estimate.isCustomQuote) return "Custom quote";
  return formatLkr(estimate.total);
}

export function formatConditionSummary(rule: Pick<PricingRule, "conditions" | "answerKey" | "operator" | "expectedValue">) {
  if (rule.conditions.length) {
    return rule.conditions
      .map((condition) => {
        if (condition.op === "always") return "Always";
        const value =
          condition.values?.length
            ? condition.values.join(" | ")
            : condition.value ??
              (condition.min != null && condition.max != null ? `${condition.min}–${condition.max}` : "");
        return `${condition.key} ${condition.op} ${value}`.trim();
      })
      .join(" AND ");
  }
  if (!rule.answerKey || rule.operator === "always") return "Always";
  return `${rule.answerKey} ${rule.operator} ${rule.expectedValue}`.trim();
}

export function formatCategory(rule: Pick<PricingRule, "category">) {
  return pricingCategoryLabels[rule.category] ?? rule.category;
}

export function formatRuleType(rule: Pick<PricingRule, "ruleKind">) {
  return pricingRuleTypeLabels[rule.ruleKind] ?? rule.ruleKind;
}

export const ESTIMATE_DISCLAIMER =
  "Final pricing may be adjusted after HelaCode reviews the project requirements and confirms the technical scope.";
