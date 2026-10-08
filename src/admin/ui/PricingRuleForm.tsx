"use client";

import { useState } from "react";
import { Field, Select, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import { AdminButton } from "@/admin/ui/chrome";
import {
  pricingCategories,
  pricingCategoryLabels,
  pricingRuleTypeLabels,
  type PricingCategory,
} from "@/lib/pricing/categories";
import type { PricingCondition, PricingRule, PricingRuleKind } from "@/lib/pricing/types";
import { validatePricingRuleInput } from "@/lib/pricing/validate";

export type PricingRuleFormValue = {
  name: string;
  lineLabel: string;
  code: string;
  category: PricingCategory;
  ruleKind: PricingRuleKind;
  amount: string;
  active: boolean;
  sortOrder: string;
  answerKey: string;
  operator: string;
  expectedValue: string;
  conditionsJson: string;
  showAdvanced: boolean;
};

export function emptyPricingRuleForm(): PricingRuleFormValue {
  return {
    name: "",
    lineLabel: "",
    code: "",
    category: "feature",
    ruleKind: "add",
    amount: "",
    active: true,
    sortOrder: "100",
    answerKey: "features",
    operator: "includes",
    expectedValue: "",
    conditionsJson: "[]",
    showAdvanced: false,
  };
}

export function pricingRuleToForm(rule: PricingRule): PricingRuleFormValue {
  return {
    name: rule.name,
    lineLabel: rule.lineLabel,
    code: rule.code ?? "",
    category: rule.category,
    ruleKind: rule.ruleKind,
    amount: rule.amount === null ? "" : String(rule.amount),
    active: rule.active,
    sortOrder: String(rule.sortOrder),
    answerKey: rule.answerKey,
    operator: rule.operator,
    expectedValue: rule.expectedValue,
    conditionsJson: JSON.stringify(rule.conditions.length ? rule.conditions : [], null, 2),
    showAdvanced: rule.conditions.length > 1,
  };
}

export function formToPayload(form: PricingRuleFormValue, { includeCode = false } = {}) {
  let conditions: PricingCondition[] = [];
  if (form.showAdvanced) {
    try {
      const parsed = JSON.parse(form.conditionsJson || "[]") as unknown;
      if (!Array.isArray(parsed)) throw new Error("Conditions must be an array.");
      conditions = parsed as PricingCondition[];
    } catch {
      throw new Error("Advanced conditions must be valid JSON.");
    }
  }

  const validated = validatePricingRuleInput({
    name: form.name,
    lineLabel: form.lineLabel || form.name,
    code: includeCode ? form.code || null : form.code || null,
    category: form.category,
    ruleKind: form.ruleKind,
    amount: form.ruleKind === "custom" || form.amount === "" ? null : Number(form.amount),
    active: form.active,
    sortOrder: Number(form.sortOrder || 0),
    answerKey: form.answerKey,
    operator: form.operator,
    expectedValue: form.expectedValue,
    conditions,
  });

  return {
    name: validated.name,
    lineLabel: validated.lineLabel,
    ...(includeCode ? { code: validated.code } : {}),
    category: validated.category,
    ruleKind: validated.ruleKind,
    amount: validated.amount,
    active: validated.active,
    sortOrder: validated.sortOrder,
    answerKey: validated.answerKey,
    operator: validated.operator,
    expectedValue: validated.expectedValue,
    conditions: validated.conditions,
  };
}

const answerKeyHints = [
  { value: "project_type", label: "project_type" },
  { value: "features", label: "features" },
  { value: "product_count", label: "product_count" },
  { value: "page_count", label: "page_count" },
  { value: "booking_complexity", label: "booking_complexity" },
  { value: "need_copywriting", label: "need_copywriting" },
  { value: "need_business_email", label: "need_business_email" },
];

export function PricingRuleForm({
  initial,
  includeCode,
  submitLabel,
  onSubmit,
}: {
  initial: PricingRuleFormValue;
  includeCode?: boolean;
  submitLabel: string;
  onSubmit: (value: PricingRuleFormValue) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function patch(partial: Partial<PricingRuleFormValue>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
          formToPayload(form, { includeCode });
        } catch (err) {
          setError(err instanceof Error ? err.message : "Check the form and try again.");
          setBusy(false);
          return;
        }
        void onSubmit(form)
          .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save."))
          .finally(() => setBusy(false));
      }}
    >
      <section className="space-y-4">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/40">Rule</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" hint="Internal and customer-facing label.">
            <TextInput
              value={form.name}
              onChange={(event) => {
                const name = event.target.value;
                patch({
                  name,
                  lineLabel: form.lineLabel === form.name || !form.lineLabel ? name : form.lineLabel,
                });
              }}
              placeholder="Admin Panel"
              required
            />
          </Field>
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(event) => patch({ category: event.target.value as PricingCategory })}
            >
              {pricingCategories.map((category) => (
                <option key={category} value={category}>
                  {pricingCategoryLabels[category]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Rule type">
            <Select
              value={form.ruleKind}
              onChange={(event) => {
                const ruleKind = event.target.value as PricingRuleKind;
                patch({
                  ruleKind,
                  amount: ruleKind === "custom" ? "" : form.amount,
                  category: ruleKind === "base" && form.category === "feature" ? "base" : form.category,
                });
              }}
            >
              {(Object.keys(pricingRuleTypeLabels) as PricingRuleKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {pricingRuleTypeLabels[kind]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Price (LKR)"
            hint={form.ruleKind === "custom" ? "Leave empty for a custom quote." : "Whole rupees only. Shown as Rs."}
          >
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-white/40">
                Rs.
              </span>
              <TextInput
                className="pl-10"
                type="number"
                min={0}
                step={1000}
                inputMode="numeric"
                value={form.amount}
                disabled={form.ruleKind === "custom"}
                placeholder={form.ruleKind === "custom" ? "Custom quote" : "15000"}
                onChange={(event) => patch({ amount: event.target.value })}
              />
            </div>
          </Field>
          <Field label="Display order" hint="Lower numbers appear first on estimates.">
            <TextInput
              type="number"
              min={0}
              value={form.sortOrder}
              onChange={(event) => patch({ sortOrder: event.target.value })}
            />
          </Field>
        </div>

        <Toggle checked={form.active} onChange={(active) => patch({ active })} label="Active — include in customer estimates" />
      </section>

      <section className="space-y-4 border-t border-white/8 pt-6">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/40">Condition</h2>
        <p className="text-[13px] text-white/45">
          When this matches the questionnaire answers, the price is added to Estimated Project Cost.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Answer key">
            <TextInput
              list="pricing-answer-keys"
              value={form.answerKey}
              placeholder="features"
              onChange={(event) => patch({ answerKey: event.target.value })}
              disabled={form.operator === "always"}
            />
            <datalist id="pricing-answer-keys">
              {answerKeyHints.map((hint) => (
                <option key={hint.value} value={hint.value} />
              ))}
            </datalist>
          </Field>
          <Field label="Operator">
            <Select value={form.operator} onChange={(event) => patch({ operator: event.target.value })}>
              <option value="eq">equals</option>
              <option value="neq">does not equal</option>
              <option value="includes">includes</option>
              <option value="in">in list</option>
              <option value="not_in">not in list</option>
              <option value="gt">greater than</option>
              <option value="gte">greater or equal</option>
              <option value="lt">less than</option>
              <option value="lte">less or equal</option>
              <option value="always">always</option>
            </Select>
          </Field>
          <Field label="Expected value" hint="Examples: business, admin_panel, 20-100, yes">
            <TextInput
              value={form.expectedValue}
              placeholder="admin_panel"
              onChange={(event) => patch({ expectedValue: event.target.value })}
              disabled={form.operator === "always"}
            />
          </Field>
        </div>

        <button
          type="button"
          className="text-[13px] text-gold hover:underline"
          onClick={() => patch({ showAdvanced: !form.showAdvanced })}
        >
          {form.showAdvanced ? "Hide advanced conditions" : "Advanced conditions (JSON AND rules)"}
        </button>
        {form.showAdvanced ? (
          <Field
            label="Conditions JSON"
            hint='Use when multiple answers must match. Example: [{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"20-100"}]'
          >
            <TextArea
              className="min-h-36 font-mono text-[12px]"
              value={form.conditionsJson}
              onChange={(event) => patch({ conditionsJson: event.target.value })}
            />
          </Field>
        ) : null}
      </section>

      {includeCode ? (
        <section className="space-y-4 border-t border-white/8 pt-6">
          <Field label="Code (optional)" hint="Stable key for seeded rules. Lowercase, e.g. feature_blog.">
            <TextInput
              value={form.code}
              onChange={(event) => patch({ code: event.target.value })}
              placeholder="feature_admin_panel"
            />
          </Field>
        </section>
      ) : form.code ? (
        <p className="border-t border-white/8 pt-4 text-[12px] text-white/40">
          System code <span className="font-mono text-white/70">{form.code}</span>
        </p>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-white/8 pt-5">
        <AdminButton type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </AdminButton>
        <p className="text-[12px] text-white/40">Changes apply to new estimate calculations immediately. Currency is LKR (Rs.).</p>
      </div>
    </form>
  );
}
