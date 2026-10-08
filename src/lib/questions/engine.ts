import type { AnswerValue, Answers, OnboardingQuestion, QuestionType, ShowOp, ShowWhen } from "@/lib/onboarding/types";
import type {
  AnswerType,
  ConditionOperator,
  QuestionConditionInput,
  QuestionDefinition,
} from "@/lib/questions/types";

function asText(value: AnswerValue | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function asList(value: AnswerValue | undefined) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asNumber(value: AnswerValue | undefined): number | null {
  const text = asText(value);
  if (!text) return null;
  const parsed = Number(text.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

/** Evaluate one show-when condition against answers (key → value). */
export function conditionMatches(
  condition: { key: string; operator: ConditionOperator; expectedValue: string },
  answers: Answers,
): boolean {
  const raw = answers[condition.key];
  const text = asText(raw);
  const list = asList(raw);
  const expected = condition.expectedValue.trim();
  const expectedList = expected
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
  const numeric = asNumber(raw);
  const expectedNumber = Number(expected);

  switch (condition.operator) {
    case "eq":
      return text === expected;
    case "neq":
      return text !== expected;
    case "includes":
      return list.includes(expected);
    case "in":
      return expectedList.length > 0 && expectedList.includes(text);
    case "not_in":
      return text !== "" && expectedList.length > 0 && !expectedList.includes(text);
    case "gt":
      return numeric !== null && Number.isFinite(expectedNumber) && numeric > expectedNumber;
    case "lt":
      return numeric !== null && Number.isFinite(expectedNumber) && numeric < expectedNumber;
    default:
      return false;
  }
}

export function isQuestionVisible(question: QuestionDefinition, answers: Answers, byId: Map<string, QuestionDefinition>) {
  if (!question.active) return false;
  if (!question.conditions.length) return true;
  return question.conditions.every((rule) => {
    const depends = byId.get(rule.dependsOnQuestionId);
    const key = rule.dependsOnKey || depends?.key;
    if (!key) return false;
    return conditionMatches(
      { key, operator: rule.operator, expectedValue: rule.expectedValue },
      answers,
    );
  });
}

export function visibleQuestionDefinitions(questions: QuestionDefinition[], answers: Answers) {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return questions
    .filter((question) => question.active)
    .sort((a, b) => a.step - b.step || a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
    .filter((question) => isQuestionVisible(question, answers, byId));
}

export function answerTypeToOnboardingType(type: AnswerType): QuestionType {
  switch (type) {
    case "textarea":
      return "textarea";
    case "select":
    case "budget":
      return "single";
    case "multiselect":
      return "multi";
    case "boolean":
      return "boolean";
    case "file":
      return "files";
    case "email":
      return "email";
    case "tel":
      return "tel";
    case "number":
    case "date":
    case "text":
    default:
      return "text";
  }
}

function conditionToShowWhen(rule: QuestionConditionInput, byId: Map<string, QuestionDefinition>): ShowWhen | null {
  const depends = byId.get(rule.dependsOnQuestionId);
  const key = rule.dependsOnKey || depends?.key;
  if (!key) return null;
  const opMap: Record<ConditionOperator, ShowOp> = {
    eq: "eq",
    neq: "neq",
    includes: "includes",
    in: "in",
    not_in: "notIn",
    gt: "gt",
    lt: "lt",
  };
  if (rule.operator === "in" || rule.operator === "not_in") {
    return {
      key,
      op: opMap[rule.operator],
      values: rule.expectedValue
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean),
    };
  }
  return { key, op: opMap[rule.operator], value: rule.expectedValue };
}

/** Convert DB question definitions into the onboarding wizard shape. */
export function toOnboardingQuestions(questions: QuestionDefinition[]): OnboardingQuestion[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return questions
    .filter((question) => question.active)
    .sort((a, b) => a.step - b.step || a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
    .map((question) => {
      const showWhen = question.conditions
        .map((rule) => conditionToShowWhen(rule, byId))
        .filter((rule): rule is ShowWhen => Boolean(rule));

      let options = question.options.map((option) => ({
        value: option.value,
        label: option.label,
      }));
      if (question.answerType === "boolean" && options.length === 0) {
        options = [
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ];
      }

      return {
        key: question.key,
        step: question.step,
        label: question.label,
        hint: question.help || undefined,
        type: answerTypeToOnboardingType(question.answerType),
        required: question.required,
        placeholder: question.placeholder || undefined,
        options: options.length ? options : undefined,
        showWhen: showWhen.length ? showWhen : undefined,
      };
    });
}

export function categoriesFromQuestions(questions: QuestionDefinition[]) {
  const map = new Map<string, number>();
  for (const question of questions.filter((item) => item.active)) {
    const current = map.get(question.category);
    if (current === undefined || question.sortOrder < current) {
      map.set(question.category, question.sortOrder);
    }
  }
  return [...map.entries()]
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .map(([category]) => category);
}
