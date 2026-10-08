"use client";

import { useMemo, useState } from "react";
import { AdminButton } from "@/admin/ui/chrome";
import { Field, Select, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import {
  answerTypeLabels,
  answerTypeNeedsOptions,
  answerTypes,
  conditionOperatorLabels,
  conditionOperators,
  defaultQuestionCategories,
  slugifyQuestionKey,
  type AnswerType,
  type ConditionOperator,
  type QuestionDefinition,
  type QuestionInput,
} from "@/lib/questions/types";

type OptionRow = { label: string; value: string };
type ConditionRow = { dependsOnQuestionId: string; operator: ConditionOperator; expectedValue: string };

export function QuestionForm({
  initial,
  allQuestions,
  onSubmit,
  busy,
  error,
}: {
  initial?: QuestionDefinition;
  allQuestions: QuestionDefinition[];
  onSubmit: (input: QuestionInput) => Promise<void>;
  busy?: boolean;
  error?: string;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [key, setKey] = useState(initial?.key ?? "");
  const [keyTouched, setKeyTouched] = useState(Boolean(initial));
  const [help, setHelp] = useState(initial?.help ?? "");
  const [placeholder, setPlaceholder] = useState(initial?.placeholder ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Website requirements");
  const [answerType, setAnswerType] = useState<AnswerType>(initial?.answerType ?? "select");
  const [required, setRequired] = useState(initial?.required ?? true);
  const [active, setActive] = useState(initial?.active ?? true);
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 100));
  const [step, setStep] = useState(String(initial?.step ?? 3));
  const [options, setOptions] = useState<OptionRow[]>(
    initial?.options.length
      ? initial.options.map((option) => ({ label: option.label, value: option.value }))
      : [
          { label: "", value: "" },
          { label: "", value: "" },
        ],
  );
  const [conditions, setConditions] = useState<ConditionRow[]>(
    initial?.conditions.map((rule) => ({
      dependsOnQuestionId: rule.dependsOnQuestionId,
      operator: rule.operator,
      expectedValue: rule.expectedValue,
    })) ?? [],
  );

  const previousQuestions = useMemo(
    () =>
      allQuestions
        .filter((question) => question.id !== initial?.id)
        .sort((a, b) => a.step - b.step || a.sortOrder - b.sortOrder),
    [allQuestions, initial?.id],
  );

  const categories = useMemo(() => {
    const set = new Set<string>([...defaultQuestionCategories, ...allQuestions.map((q) => q.category), category]);
    return [...set].filter(Boolean).sort((a, b) => a.localeCompare(b));
  }, [allQuestions, category]);

  const needsOptions = answerTypeNeedsOptions(answerType);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await onSubmit({
      key: initial ? initial.key : key || slugifyQuestionKey(label),
      label,
      help,
      placeholder,
      category,
      answerType,
      required,
      active,
      sortOrder: Number(sortOrder) || 0,
      step: Number(step) || 1,
      options: needsOptions
        ? options
            .filter((row) => row.label.trim())
            .map((row, index) => ({
              label: row.label.trim(),
              value: row.value.trim() || slugifyQuestionKey(row.label),
              sortOrder: index,
            }))
        : [],
      conditions: conditions.filter((row) => row.dependsOnQuestionId && row.expectedValue.trim()),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
      <Field label="Question">
        <TextInput
          value={label}
          onChange={(event) => {
            setLabel(event.target.value);
            if (!keyTouched && !initial) setKey(slugifyQuestionKey(event.target.value));
          }}
          required
          placeholder="Number of products"
        />
      </Field>

      {!initial ? (
        <Field label="Key" hint="Stable machine key used in answers and pricing rules. Cannot change later.">
          <TextInput
            value={key}
            onChange={(event) => {
              setKeyTouched(true);
              setKey(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"));
            }}
            required
            placeholder="number_of_products"
          />
        </Field>
      ) : (
        <p className="text-sm text-white/45">
          Key: <span className="font-mono text-white/70">{initial.key}</span>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Or custom category">
          <TextInput value={category} onChange={(event) => setCategory(event.target.value)} />
        </Field>
        <Field label="Answer type">
          <Select value={answerType} onChange={(event) => setAnswerType(event.target.value as AnswerType)}>
            {answerTypes.map((type) => (
              <option key={type} value={type}>
                {answerTypeLabels[type]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Step (wizard section)">
          <TextInput type="number" min={1} max={50} value={step} onChange={(event) => setStep(event.target.value)} />
        </Field>
        <Field label="Display order">
          <TextInput type="number" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
        </Field>
      </div>

      <Field label="Help text">
        <TextArea value={help} onChange={(event) => setHelp(event.target.value)} rows={2} />
      </Field>
      <Field label="Placeholder">
        <TextInput value={placeholder} onChange={(event) => setPlaceholder(event.target.value)} />
      </Field>

      <div className="flex flex-wrap gap-6">
        <Toggle checked={required} onChange={setRequired} label="Required" />
        <Toggle checked={active} onChange={setActive} label="Active" />
      </div>

      {needsOptions ? (
        <div className="space-y-3 rounded-lg border border-white/8 bg-elevated/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-white">Options</p>
            <AdminButton
              type="button"
              variant="ghost"
              onClick={() => setOptions((current) => [...current, { label: "", value: "" }])}
            >
              Add option
            </AdminButton>
          </div>
          {answerType === "boolean" ? (
            <p className="text-[12px] text-white/40">Yes/No defaults to Yes and No if you leave options empty.</p>
          ) : null}
          {options.map((option, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <TextInput
                placeholder="Label"
                value={option.label}
                onChange={(event) =>
                  setOptions((current) =>
                    current.map((row, rowIndex) => (rowIndex === index ? { ...row, label: event.target.value } : row)),
                  )
                }
              />
              <TextInput
                placeholder="Value"
                value={option.value}
                onChange={(event) =>
                  setOptions((current) =>
                    current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, value: event.target.value.toLowerCase().replace(/[^a-z0-9_]+/g, "_") } : row,
                    ),
                  )
                }
              />
              <AdminButton
                type="button"
                variant="ghost"
                onClick={() => setOptions((current) => current.filter((_, rowIndex) => rowIndex !== index))}
              >
                Remove
              </AdminButton>
            </div>
          ))}
        </div>
      ) : null}

      <div className="space-y-3 rounded-lg border border-white/8 bg-elevated/40 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-white">Show this question when</p>
            <p className="mt-1 text-[12px] text-white/40">
              All conditions must match. Example: Website Type equals ecommerce.
            </p>
          </div>
          <AdminButton
            type="button"
            variant="ghost"
            onClick={() =>
              setConditions((current) => [
                ...current,
                {
                  dependsOnQuestionId: previousQuestions[0]?.id ?? "",
                  operator: "eq",
                  expectedValue: "",
                },
              ])
            }
          >
            Add condition
          </AdminButton>
        </div>
        {conditions.length === 0 ? (
          <p className="text-sm text-white/45">Always shown (no conditions).</p>
        ) : (
          conditions.map((rule, index) => (
            <div key={index} className="grid gap-2 lg:grid-cols-[1.4fr_0.9fr_1fr_auto]">
              <Select
                value={rule.dependsOnQuestionId}
                onChange={(event) =>
                  setConditions((current) =>
                    current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, dependsOnQuestionId: event.target.value } : row,
                    ),
                  )
                }
              >
                <option value="">Previous question…</option>
                {previousQuestions.map((question) => (
                  <option key={question.id} value={question.id}>
                    {question.label} ({question.key})
                  </option>
                ))}
              </Select>
              <Select
                value={rule.operator}
                onChange={(event) =>
                  setConditions((current) =>
                    current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, operator: event.target.value as ConditionOperator } : row,
                    ),
                  )
                }
              >
                {conditionOperators.map((op) => (
                  <option key={op} value={op}>
                    {conditionOperatorLabels[op]}
                  </option>
                ))}
              </Select>
              <TextInput
                placeholder="Value (use | for lists)"
                value={rule.expectedValue}
                onChange={(event) =>
                  setConditions((current) =>
                    current.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, expectedValue: event.target.value } : row,
                    ),
                  )
                }
              />
              <AdminButton
                type="button"
                variant="ghost"
                onClick={() => setConditions((current) => current.filter((_, rowIndex) => rowIndex !== index))}
              >
                Remove
              </AdminButton>
            </div>
          ))
        )}
      </div>

      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <AdminButton type="submit" disabled={busy}>
        {busy ? "Saving…" : initial ? "Save question" : "Add question"}
      </AdminButton>
    </form>
  );
}
