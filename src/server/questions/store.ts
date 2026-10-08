import { onboardingQuestions } from "@/lib/onboarding/catalog";
import type { OnboardingQuestion, QuestionType } from "@/lib/onboarding/types";
import { onboardingSteps } from "@/lib/onboarding/types";
import { toOnboardingQuestions } from "@/lib/questions/engine";
import {
  buildQuestionnaireSteps,
  toQuestionnaireQuestions,
  type QuestionnairePayload,
} from "@/lib/questions/questionnaire";
import {
  answerTypeNeedsOptions,
  isAnswerType,
  isConditionOperator,
  slugifyQuestionKey,
  type AnswerType,
  type QuestionDefinition,
  type QuestionInput,
  type QuestionOptionInput,
} from "@/lib/questions/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

type QuestionRow = {
  id: string;
  key: string;
  label: string;
  help: string | null;
  placeholder?: string | null;
  category?: string | null;
  field_type: string;
  required: boolean;
  sort_order: number;
  step?: number | null;
  active?: boolean | null;
  published?: boolean | null;
  created_at?: string;
  updated_at?: string;
  question_options?: { id?: string; label: string; value: string; sort_order: number }[] | null;
  question_conditions?: {
    id?: string;
    depends_on_question_id: string;
    operator: string;
    expected_value: string;
  }[] | null;
};

function mapFieldType(type: string): AnswerType {
  if (isAnswerType(type)) return type;
  if (type === "select") return "select";
  if (type === "multiselect") return "multiselect";
  return "text";
}

function mapQuestion(row: QuestionRow, keyById: Map<string, { key: string; label: string }>): QuestionDefinition {
  const answerType = mapFieldType(row.field_type);
  const options = [...(row.question_options ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((option) => ({ label: option.label, value: option.value, sortOrder: option.sort_order }));
  const conditions = [...(row.question_conditions ?? [])].map((rule) => {
    const depends = keyById.get(rule.depends_on_question_id);
    return {
      dependsOnQuestionId: rule.depends_on_question_id,
      dependsOnKey: depends?.key,
      dependsOnLabel: depends?.label,
      operator: isConditionOperator(rule.operator) ? rule.operator : "eq",
      expectedValue: rule.expected_value ?? "",
    };
  });

  return {
    id: row.id,
    key: row.key,
    label: row.label,
    help: row.help ?? "",
    placeholder: row.placeholder ?? "",
    category: (row.category ?? "General").trim() || "General",
    answerType,
    required: Boolean(row.required),
    sortOrder: Number(row.sort_order ?? 0),
    step: Number(row.step ?? 1),
    active: row.active ?? row.published ?? true,
    options,
    conditions,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const selectFull = `
  id, key, label, help, placeholder, category, field_type, required, sort_order, step, active, published, created_at, updated_at,
  question_options ( id, label, value, sort_order ),
  question_conditions!question_id ( id, depends_on_question_id, operator, expected_value )
`;

async function loadRows(activeOnly: boolean, useServiceRole: boolean) {
  const supabase = useServiceRole ? createServiceClient() : await createSupabaseServerClient();
  let query = supabase.from("questions").select(selectFull).order("sort_order", { ascending: true });
  if (activeOnly) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data as unknown as QuestionRow[] | null) ?? [];
  const keyById = new Map(rows.map((row) => [row.id, { key: row.key, label: row.label }]));
  return rows.map((row) => mapQuestion(row, keyById));
}

function onboardingTypeToFieldType(type: QuestionType): AnswerType {
  switch (type) {
    case "textarea":
      return "textarea";
    case "single":
      return "select";
    case "multi":
      return "multiselect";
    case "boolean":
      return "boolean";
    case "files":
      return "file";
    case "email":
      return "email";
    case "tel":
      return "tel";
    default:
      return "text";
  }
}

const categoryByStep: Record<number, string> = {
  1: "Basic information",
  2: "Project type",
  3: "Website requirements",
  4: "Design preferences",
  5: "Content",
  6: "Features",
  7: "Domain and hosting",
  8: "Budget",
  9: "Timeline",
  10: "Final review",
};

/** One-time seed from the static catalog when the questions table is empty. */
export async function seedQuestionsFromCatalogIfEmpty() {
  const service = createServiceClient();
  const { count, error } = await service.from("questions").select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  if ((count ?? 0) > 0) return { seeded: false, count: count ?? 0 };

  const rows = onboardingQuestions.map((question, index) => ({
    key: question.key,
    label: question.label,
    help: question.hint ?? "",
    placeholder: question.placeholder ?? "",
    category: categoryByStep[question.step] ?? "General",
    field_type: onboardingTypeToFieldType(question.type),
    required: Boolean(question.required),
    sort_order: index * 10,
    step: question.step,
    active: true,
    published: true,
  }));

  const { data, error: insertError } = await service.from("questions").insert(rows).select("id, key");
  if (insertError) throw new Error(insertError.message);
  const ids = new Map((data ?? []).map((row) => [row.key as string, row.id as string]));

  const options = onboardingQuestions.flatMap((question) => {
    const questionId = ids.get(question.key);
    if (!questionId) return [];
    return (question.options ?? []).map((option, index) => ({
      question_id: questionId,
      label: option.label,
      value: option.value,
      sort_order: index,
    }));
  });
  if (options.length) {
    const { error: optionsError } = await service.from("question_options").insert(options);
    if (optionsError) throw new Error(optionsError.message);
  }

  const conditions = onboardingQuestions.flatMap((question) => {
    const questionId = ids.get(question.key);
    if (!questionId || !question.showWhen?.length) return [];
    return question.showWhen.flatMap((rule) => {
      const dependsOn = ids.get(rule.key);
      if (!dependsOn) return [];
      const operator = rule.op === "notIn" ? "not_in" : rule.op;
      const expected = rule.values?.join("|") || rule.value || "";
      return [{ question_id: questionId, depends_on_question_id: dependsOn, operator, expected_value: expected }];
    });
  });
  if (conditions.length) {
    const { error: conditionsError } = await service.from("question_conditions").insert(conditions);
    if (conditionsError) throw new Error(conditionsError.message);
  }

  return { seeded: true, count: rows.length };
}

export async function listAdminQuestions(): Promise<QuestionDefinition[]> {
  await seedQuestionsFromCatalogIfEmpty();
  return loadRows(false, false);
}

export async function getAdminQuestion(id: string): Promise<QuestionDefinition | null> {
  const all = await listAdminQuestions();
  return all.find((question) => question.id === id) ?? null;
}

export async function loadActiveQuestionDefinitions(): Promise<QuestionDefinition[]> {
  await seedQuestionsFromCatalogIfEmpty();
  return loadRows(true, true);
}

export async function loadActiveOnboardingCatalog(): Promise<OnboardingQuestion[]> {
  try {
    const definitions = await loadActiveQuestionDefinitions();
    if (!definitions.length) return onboardingQuestions;
    return toOnboardingQuestions(definitions);
  } catch {
    return onboardingQuestions;
  }
}

/** Public Start a Project structure. Uses the database when it is available. */
export async function loadPublicQuestionnaire(): Promise<QuestionnairePayload> {
  try {
    const definitions = await loadActiveQuestionDefinitions();
    const questions = toQuestionnaireQuestions(definitions);
    if (questions.length) {
      return { steps: buildQuestionnaireSteps(questions), questions };
    }
  } catch (error) {
    console.error("[questions]", error instanceof Error ? error.message : error);
  }
  return catalogQuestionnaire();
}

function catalogQuestionnaire(): QuestionnairePayload {
  const questions = onboardingQuestions.map((question, index) => ({
    id: question.key,
    key: question.key,
    label: question.label,
    help: question.hint ?? "",
    placeholder: question.placeholder ?? "",
    category: categoryByStep[question.step] ?? `Step ${question.step}`,
    answerType: onboardingTypeToFieldType(question.type),
    required: Boolean(question.required),
    sortOrder: index * 10,
    step: question.step,
    options: (question.options ?? []).map((option) => ({
      value: option.value,
      label: option.label,
      detail: option.detail,
    })),
    conditions: (question.showWhen ?? []).map((rule) => ({
      key: rule.key,
      operator: rule.op === "notIn" ? ("not_in" as const) : rule.op,
      value: rule.values?.join("|") || rule.value || "",
    })),
  }));
  const titled = new Map(onboardingSteps.map((step) => [step.id, step]));
  return {
    questions,
    steps: buildQuestionnaireSteps(questions).map((step) => {
      const known = titled.get(step.id);
      return known ? { id: step.id, title: known.title, lede: known.lede } : step;
    }),
  };
}

export async function resolveQuestionIdsByKey(keys: string[]) {
  const service = createServiceClient();
  await seedQuestionsFromCatalogIfEmpty();
  const { data, error } = await service.from("questions").select("id, key").in("key", keys);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((row) => [row.key as string, row.id as string]));
}

function validateInput(input: QuestionInput, { requireKey = false } = {}) {
  const label = input.label.trim();
  if (label.length < 2) throw new Error("Enter a question label.");
  if (!input.category.trim()) throw new Error("Enter a category.");
  if (!isAnswerType(input.answerType)) throw new Error("Choose a valid answer type.");
  if (!Number.isFinite(input.sortOrder)) throw new Error("Enter a display order.");
  if (!Number.isInteger(input.step) || input.step < 1 || input.step > 50) {
    throw new Error("Step must be between 1 and 50.");
  }
  const key = (input.key ?? slugifyQuestionKey(label)).trim().toLowerCase();
  if (!/^[a-z0-9_]+$/.test(key)) throw new Error("Key must use lowercase letters, numbers, and underscores.");
  if (requireKey && !key) throw new Error("Question key is required.");

  const options = (input.options ?? [])
    .map((option, index) => ({
      label: option.label.trim(),
      value: (option.value || option.label).trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
      sortOrder: option.sortOrder ?? index,
    }))
    .filter((option) => option.label && option.value);

  if (answerTypeNeedsOptions(input.answerType) && input.answerType !== "boolean" && options.length < 2) {
    throw new Error("Add at least two options for this answer type.");
  }

  const conditions = (input.conditions ?? []).map((rule) => {
    if (!rule.dependsOnQuestionId) throw new Error("Choose a previous question for each condition.");
    if (!isConditionOperator(rule.operator)) throw new Error("Choose a valid condition operator.");
    if (!rule.expectedValue.trim()) throw new Error("Enter a condition value.");
    return {
      dependsOnQuestionId: rule.dependsOnQuestionId,
      operator: rule.operator,
      expectedValue: rule.expectedValue.trim(),
    };
  });

  return {
    key,
    label,
    help: (input.help ?? "").trim(),
    placeholder: (input.placeholder ?? "").trim(),
    category: input.category.trim(),
    answerType: input.answerType,
    required: Boolean(input.required),
    sortOrder: Math.round(input.sortOrder),
    step: input.step,
    active: Boolean(input.active),
    options,
    conditions,
  };
}

async function replaceOptionsAndConditions(
  questionId: string,
  options: QuestionOptionInput[],
  conditions: { dependsOnQuestionId: string; operator: string; expectedValue: string }[],
) {
  const supabase = await createSupabaseServerClient();
  await supabase.from("question_options").delete().eq("question_id", questionId);
  await supabase.from("question_conditions").delete().eq("question_id", questionId);

  if (options.length) {
    const { error } = await supabase.from("question_options").insert(
      options.map((option, index) => ({
        question_id: questionId,
        label: option.label,
        value: option.value,
        sort_order: option.sortOrder ?? index,
      })),
    );
    if (error) throw new Error(error.message);
  }

  if (conditions.length) {
    const { error } = await supabase.from("question_conditions").insert(
      conditions.map((rule) => ({
        question_id: questionId,
        depends_on_question_id: rule.dependsOnQuestionId,
        operator: rule.operator,
        expected_value: rule.expectedValue,
      })),
    );
    if (error) throw new Error(error.message);
  }
}

export async function createQuestion(input: QuestionInput): Promise<QuestionDefinition> {
  const parsed = validateInput(input, { requireKey: true });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("questions")
    .insert({
      key: parsed.key,
      label: parsed.label,
      help: parsed.help,
      placeholder: parsed.placeholder,
      category: parsed.category,
      field_type: parsed.answerType,
      required: parsed.required,
      sort_order: parsed.sortOrder,
      step: parsed.step,
      active: parsed.active,
      published: parsed.active,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not create question.");

  await replaceOptionsAndConditions(data.id as string, parsed.options, parsed.conditions);
  const created = await getAdminQuestion(data.id as string);
  if (!created) throw new Error("Could not load question.");
  return created;
}

export async function updateQuestion(id: string, input: QuestionInput): Promise<QuestionDefinition> {
  const existing = await getAdminQuestion(id);
  if (!existing) throw new Error("Question not found.");
  const parsed = validateInput({ ...input, key: existing.key });
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("questions")
    .update({
      label: parsed.label,
      help: parsed.help,
      placeholder: parsed.placeholder,
      category: parsed.category,
      field_type: parsed.answerType,
      required: parsed.required,
      sort_order: parsed.sortOrder,
      step: parsed.step,
      active: parsed.active,
      published: parsed.active,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await replaceOptionsAndConditions(id, parsed.options, parsed.conditions);
  const updated = await getAdminQuestion(id);
  if (!updated) throw new Error("Could not reload question.");
  return updated;
}

export async function setQuestionActive(id: string, active: boolean) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("questions").update({ active, published: active }).eq("id", id);
  if (error) throw new Error(error.message);
  return getAdminQuestion(id);
}

export async function deleteQuestion(id: string) {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("project_answers")
    .select("id", { count: "exact", head: true })
    .eq("question_id", id);
  if ((count ?? 0) > 0) {
    throw new Error("This question has answers. Disable it instead of deleting.");
  }
  const { error } = await supabase.from("questions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function reorderQuestions(orderedIds: string[]) {
  if (!orderedIds.length) return listAdminQuestions();
  const supabase = await createSupabaseServerClient();
  await Promise.all(
    orderedIds.map(async (id, index) => {
      const { error } = await supabase.from("questions").update({ sort_order: (index + 1) * 10 }).eq("id", id);
      if (error) throw new Error(error.message);
    }),
  );
  return listAdminQuestions();
}
