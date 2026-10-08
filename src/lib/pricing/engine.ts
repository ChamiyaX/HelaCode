import type { Answers, AnswerValue } from "@/lib/onboarding/types";
import type {
  EstimateLine,
  PricingCondition,
  PricingConditionOp,
  PricingRule,
  ProjectEstimate,
} from "@/lib/pricing/types";

function asStrings(value: AnswerValue | undefined): string[] {
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return value.map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function asNumber(value: AnswerValue | undefined): number | null {
  const text = asStrings(value)[0];
  if (!text) return null;
  const parsed = Number(text.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeOp(op: PricingConditionOp | string): PricingConditionOp {
  if (op === "notIn") return "not_in";
  return op as PricingConditionOp;
}

export function conditionMatches(condition: PricingCondition, answers: Answers): boolean {
  const op = normalizeOp(condition.op);
  if (op === "always") return true;

  const raw = answers[condition.key];
  const strings = asStrings(raw);
  const first = strings[0] ?? "";
  const numeric = asNumber(raw);
  const expected = (condition.value ?? "").trim();
  const expectedList = (condition.values ?? []).map((item) => item.trim()).filter(Boolean);

  switch (op) {
    case "eq":
      return first === expected;
    case "neq":
      return first !== expected;
    case "includes":
      return strings.includes(expected);
    case "in":
      return expectedList.length > 0 && expectedList.includes(first);
    case "not_in":
      return expectedList.length > 0 && first !== "" && !expectedList.includes(first);
    case "gt":
      return numeric !== null && numeric > Number(expected);
    case "gte":
      return numeric !== null && numeric >= Number(expected);
    case "lt":
      return numeric !== null && numeric < Number(expected);
    case "lte":
      return numeric !== null && numeric <= Number(expected);
    case "between": {
      const min = condition.min ?? Number(expected);
      const max = condition.max ?? Number(condition.values?.[0] ?? Number.NaN);
      return numeric !== null && Number.isFinite(min) && Number.isFinite(max) && numeric >= min && numeric <= max;
    }
    default:
      return false;
  }
}

function legacyConditions(rule: PricingRule): PricingCondition[] {
  if (rule.conditions.length) return rule.conditions;
  const op = normalizeOp(rule.operator);
  if (op === "always" || !rule.answerKey) return [{ key: rule.answerKey || "*", op: "always" }];
  if (op === "in" || op === "not_in") {
    return [
      {
        key: rule.answerKey,
        op,
        values: rule.expectedValue
          .split("|")
          .map((item) => item.trim())
          .filter(Boolean),
      },
    ];
  }
  return [{ key: rule.answerKey, op, value: rule.expectedValue }];
}

export function ruleMatches(rule: PricingRule, answers: Answers): boolean {
  if (!rule.active) return false;
  const conditions = legacyConditions(rule);
  if (!conditions.length) return false;
  return conditions.every((condition) => conditionMatches(condition, answers));
}

function lineFromRule(rule: PricingRule): EstimateLine {
  const custom = rule.ruleKind === "custom" || rule.amount === null;
  return {
    ruleId: rule.id,
    code: rule.code,
    label: rule.lineLabel.trim() || rule.name,
    kind: rule.ruleKind,
    amount: custom ? null : Number(rule.amount),
    custom,
  };
}

export function evaluateEstimate(rules: PricingRule[], answers: Answers): ProjectEstimate {
  const matched = rules
    .filter((rule) => ruleMatches(rule, answers))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map(lineFromRule);

  const numeric = matched.filter((line) => typeof line.amount === "number" && Number.isFinite(line.amount));
  const subtotal = numeric.reduce((sum, line) => sum + (line.amount ?? 0), 0);
  const isCustomQuote = matched.some((line) => line.custom);
  const hasEstimate = matched.length > 0;

  return {
    currency: "LKR",
    lines: matched,
    subtotal,
    total: isCustomQuote ? null : subtotal,
    isCustomQuote,
    hasEstimate,
  };
}

export function parseConditions(value: unknown): PricingCondition[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const key = typeof row.key === "string" ? row.key.trim() : "";
    const op = typeof row.op === "string" ? normalizeOp(row.op as PricingConditionOp) : null;
    if (!key || !op) return [];
    const condition: PricingCondition = { key, op };
    if (typeof row.value === "string") condition.value = row.value;
    if (Array.isArray(row.values)) {
      condition.values = row.values.filter((entry): entry is string => typeof entry === "string");
    }
    if (typeof row.min === "number") condition.min = row.min;
    if (typeof row.max === "number") condition.max = row.max;
    return [condition];
  });
}
