import { categoryFromCode, isPricingCategory } from "@/lib/pricing/categories";
import { defaultPricingRules } from "@/lib/pricing/defaults";
import { parseConditions } from "@/lib/pricing/engine";
import type { PricingCondition, PricingRule, PricingRuleKind } from "@/lib/pricing/types";
import { validatePricingRuleInput, type PricingRuleValidationInput } from "@/lib/pricing/validate";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RuleRow = {
  id: string;
  code: string | null;
  name: string;
  line_label: string | null;
  category: string | null;
  rule_kind: string;
  amount: number | string | null;
  currency: string;
  active: boolean;
  sort_order: number;
  answer_key: string | null;
  operator: string;
  expected_value: string;
  conditions: unknown;
};

function mapRule(row: RuleRow): PricingRule {
  const amount =
    row.amount === null || row.amount === undefined || row.amount === ""
      ? null
      : Number(row.amount);
  const ruleKind = (row.rule_kind as PricingRuleKind) || "add";
  const category =
    row.category && isPricingCategory(row.category)
      ? row.category
      : categoryFromCode(row.code, ruleKind);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    lineLabel: (row.line_label || row.name || "").trim() || row.name,
    category,
    ruleKind,
    amount: amount !== null && Number.isFinite(amount) ? amount : null,
    currency: "LKR",
    active: Boolean(row.active),
    sortOrder: row.sort_order ?? 0,
    answerKey: row.answer_key ?? "",
    operator: (row.operator as PricingRule["operator"]) || "eq",
    expectedValue: row.expected_value ?? "",
    conditions: parseConditions(row.conditions),
  };
}

const selectColumns =
  "id, code, name, line_label, category, rule_kind, amount, currency, active, sort_order, answer_key, operator, expected_value, conditions";

export async function ensurePricingRules() {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) return;
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("pricing_rules").select("code");
  if (error) {
    console.error("[pricing]", error.message);
    return;
  }
  const existing = new Set((data ?? []).map((row) => row.code).filter((code): code is string => Boolean(code)));
  const missing = defaultPricingRules.filter((rule) => !existing.has(rule.code));
  if (!missing.length) return;
  const { error: insertError } = await supabase.from("pricing_rules").insert(
    missing.map((rule) => ({
      code: rule.code,
      name: rule.name,
      line_label: rule.lineLabel,
      category: rule.category,
      rule_kind: rule.ruleKind,
      amount: rule.amount,
      currency: "LKR",
      active: rule.active,
      sort_order: rule.sortOrder,
      answer_key: rule.answerKey,
      operator: rule.operator,
      expected_value: rule.expectedValue,
      conditions: rule.conditions,
    })),
  );
  if (insertError) console.error("[pricing]", insertError.message);
}

export async function listActivePricingRules(): Promise<PricingRule[]> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) return [];
  await ensurePricingRules();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("pricing_rules")
    .select(selectColumns)
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("[pricing]", error.message);
    return [];
  }
  return (data as RuleRow[] | null)?.map(mapRule) ?? [];
}

export async function listAllPricingRules(): Promise<PricingRule[]> {
  const supabase = await createSupabaseServerClient();
  await ensurePricingRules();
  const { data, error } = await supabase.from("pricing_rules").select(selectColumns).order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data as RuleRow[] | null) ?? [])
    .map(mapRule)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function getPricingRule(id: string): Promise<PricingRule | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("pricing_rules").select(selectColumns).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRule(data as RuleRow) : null;
}

export type PricingRuleInput = PricingRuleValidationInput;

function dbPayload(input: PricingRuleValidationInput, options?: { requireCode?: boolean }) {
  const validated = validatePricingRuleInput(input, options);
  return {
    validated,
    row: {
      name: validated.name,
      line_label: validated.lineLabel,
      code: validated.code,
      category: validated.category,
      rule_kind: validated.ruleKind,
      amount: validated.amount,
      currency: "LKR" as const,
      active: validated.active,
      sort_order: validated.sortOrder,
      answer_key: validated.answerKey,
      operator: validated.operator,
      expected_value: validated.expectedValue,
      conditions: validated.conditions,
    },
  };
}

export async function createPricingRule(input: PricingRuleInput) {
  const supabase = await createSupabaseServerClient();
  const { row } = dbPayload(input);
  const { data, error } = await supabase.from("pricing_rules").insert(row).select(selectColumns).single();
  if (error || !data) throw new Error(error?.message || "Could not create pricing rule.");
  return mapRule(data as RuleRow);
}

export async function updatePricingRule(id: string, input: PricingRuleInput) {
  const supabase = await createSupabaseServerClient();
  const { row } = dbPayload(input);
  const { code: _code, ...patch } = row;
  void _code;
  const { data, error } = await supabase
    .from("pricing_rules")
    .update(patch)
    .eq("id", id)
    .select(selectColumns)
    .single();
  if (error || !data) throw new Error(error?.message || "Could not update pricing rule.");
  return mapRule(data as RuleRow);
}

export async function setPricingRuleActive(id: string, active: boolean) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("pricing_rules")
    .update({ active })
    .eq("id", id)
    .select(selectColumns)
    .single();
  if (error || !data) throw new Error(error?.message || "Could not update pricing rule status.");
  return mapRule(data as RuleRow);
}

/** Deletes only inactive rules. Active rules must be disabled first. */
export async function deletePricingRule(id: string) {
  const supabase = await createSupabaseServerClient();
  const existing = await getPricingRule(id);
  if (!existing) throw new Error("Rule not found.");
  if (existing.active) {
    throw new Error("Disable this rule before deleting it. That keeps active estimates stable.");
  }
  const { error } = await supabase.from("pricing_rules").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export type { PricingCondition };
