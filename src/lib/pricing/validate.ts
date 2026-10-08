import { isPricingCategory, type PricingCategory } from "@/lib/pricing/categories";
import { parseConditions } from "@/lib/pricing/engine";
import type { PricingCondition, PricingRuleKind } from "@/lib/pricing/types";

const NAME_MAX = 120;
const PRICE_MAX = 50_000_000;
const OPERATORS = new Set([
  "eq",
  "neq",
  "includes",
  "in",
  "not_in",
  "notIn",
  "gt",
  "gte",
  "lt",
  "lte",
  "between",
  "always",
]);

export type PricingRuleValidationInput = {
  name?: unknown;
  lineLabel?: unknown;
  code?: unknown;
  category?: unknown;
  ruleKind?: unknown;
  amount?: unknown;
  active?: unknown;
  sortOrder?: unknown;
  answerKey?: unknown;
  operator?: unknown;
  expectedValue?: unknown;
  conditions?: unknown;
};

export type ValidatedPricingRule = {
  name: string;
  lineLabel: string;
  code: string | null;
  category: PricingCategory;
  ruleKind: PricingRuleKind;
  amount: number | null;
  active: boolean;
  sortOrder: number;
  answerKey: string;
  operator: string;
  expectedValue: string;
  conditions: PricingCondition[];
};

function asTrimmed(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validatePricingRuleInput(
  input: PricingRuleValidationInput,
  options: { requireCode?: boolean } = {},
): ValidatedPricingRule {
  const name = asTrimmed(input.name);
  if (name.length < 2) throw new Error("Name must be at least 2 characters.");
  if (name.length > NAME_MAX) throw new Error(`Name must be ${NAME_MAX} characters or fewer.`);

  const lineLabel = asTrimmed(input.lineLabel) || name;
  if (lineLabel.length > NAME_MAX) throw new Error("Display label is too long.");

  const codeRaw = asTrimmed(input.code);
  if (options.requireCode && !codeRaw) throw new Error("Code is required.");
  if (codeRaw && !/^[a-z][a-z0-9_]{1,62}$/.test(codeRaw)) {
    throw new Error("Code must be lowercase letters, numbers, and underscores.");
  }

  const categoryRaw = asTrimmed(input.category) || "other";
  if (!isPricingCategory(categoryRaw)) throw new Error("Choose a valid category.");

  const ruleKind = asTrimmed(input.ruleKind) as PricingRuleKind;
  if (!["base", "add", "custom"].includes(ruleKind)) {
    throw new Error("Rule type must be Base, Add-on, or Custom quote.");
  }

  let amount: number | null = null;
  if (ruleKind === "custom") {
    if (input.amount !== null && input.amount !== undefined && input.amount !== "") {
      const parsed = Number(input.amount);
      if (!Number.isFinite(parsed) || parsed !== 0) {
        throw new Error("Custom quote rules should not have a fixed price. Leave Price empty.");
      }
    }
    amount = null;
  } else {
    if (input.amount === null || input.amount === undefined || input.amount === "") {
      throw new Error("Price is required for Base and Add-on rules (LKR).");
    }
    amount = Number(input.amount);
    if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
      throw new Error("Price must be a whole number in LKR.");
    }
    if (amount < 0) throw new Error("Price cannot be negative.");
    if (amount > PRICE_MAX) throw new Error("Price is unreasonably high.");
  }

  const sortOrder = Number(input.sortOrder ?? 0);
  if (!Number.isFinite(sortOrder) || !Number.isInteger(sortOrder)) {
    throw new Error("Display order must be a whole number.");
  }
  if (sortOrder < 0 || sortOrder > 100000) {
    throw new Error("Display order must be between 0 and 100000.");
  }

  const operator = asTrimmed(input.operator) || "eq";
  if (!OPERATORS.has(operator)) throw new Error("Choose a valid condition operator.");

  const answerKey = asTrimmed(input.answerKey);
  const expectedValue = typeof input.expectedValue === "string" ? input.expectedValue.trim() : "";
  if (operator !== "always" && !answerKey) {
    throw new Error("Condition needs an answer key (for example project_type or features).");
  }
  if (answerKey && !/^[a-z][a-z0-9_]{0,62}$/.test(answerKey)) {
    throw new Error("Answer key must be lowercase letters, numbers, and underscores.");
  }
  if (["eq", "neq", "includes", "gt", "gte", "lt", "lte"].includes(operator) && !expectedValue) {
    throw new Error("Condition needs an expected value.");
  }

  let conditions: PricingCondition[] = [];
  try {
    conditions = parseConditions(input.conditions);
  } catch {
    throw new Error("Conditions must be valid JSON.");
  }
  if (!Array.isArray(input.conditions) && input.conditions != null && typeof input.conditions === "string") {
    try {
      const parsed = JSON.parse(input.conditions) as unknown;
      conditions = parseConditions(parsed);
    } catch {
      throw new Error("Conditions must be valid JSON.");
    }
  }

  if (!conditions.length && operator !== "always") {
    conditions = [
      operator === "in" || operator === "not_in" || operator === "notIn"
        ? {
            key: answerKey,
            op: operator === "notIn" ? "not_in" : operator,
            values: expectedValue
              .split("|")
              .map((item) => item.trim())
              .filter(Boolean),
          }
        : { key: answerKey, op: operator as PricingCondition["op"], value: expectedValue },
    ];
  }

  return {
    name,
    lineLabel,
    code: codeRaw || null,
    category: categoryRaw,
    ruleKind,
    amount,
    active: input.active !== false,
    sortOrder,
    answerKey,
    operator,
    expectedValue,
    conditions,
  };
}
