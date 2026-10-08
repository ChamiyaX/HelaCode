import type { Answers } from "@/lib/onboarding/types";
import type { PricingCategory } from "@/lib/pricing/categories";

export type PricingRuleKind = "base" | "add" | "custom";
export type { PricingCategory };

export type PricingConditionOp =
  | "eq"
  | "neq"
  | "includes"
  | "in"
  | "not_in"
  | "notIn"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "always";

export type PricingCondition = {
  key: string;
  op: PricingConditionOp;
  value?: string;
  values?: string[];
  min?: number;
  max?: number;
};

export type PricingRule = {
  id: string;
  code: string | null;
  name: string;
  lineLabel: string;
  category: PricingCategory;
  ruleKind: PricingRuleKind;
  amount: number | null;
  currency: "LKR";
  active: boolean;
  sortOrder: number;
  answerKey: string;
  operator: PricingConditionOp;
  expectedValue: string;
  conditions: PricingCondition[];
};

export type EstimateLine = {
  /** Present for admin / server estimates only — never required in public estimate API. */
  ruleId?: string;
  code?: string | null;
  label: string;
  kind: PricingRuleKind;
  amount: number | null;
  custom: boolean;
};

export type ProjectEstimate = {
  currency: "LKR";
  lines: EstimateLine[];
  subtotal: number;
  total: number | null;
  isCustomQuote: boolean;
  hasEstimate: boolean;
};

export type PricingAnswers = Answers;
