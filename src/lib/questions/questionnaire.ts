import type { Answers, AnswerValue, FileAnswer } from "@/lib/onboarding/types";
import { conditionMatches } from "@/lib/questions/engine";
import type { AnswerType, ConditionOperator, QuestionDefinition } from "@/lib/questions/types";

export type QuestionnaireCondition = {
  key: string;
  operator: ConditionOperator;
  value: string;
};

export type QuestionnaireOption = {
  value: string;
  label: string;
  detail?: string;
};

export type QuestionnaireQuestion = {
  id: string;
  key: string;
  label: string;
  help: string;
  placeholder: string;
  category: string;
  answerType: AnswerType;
  required: boolean;
  sortOrder: number;
  step: number;
  options: QuestionnaireOption[];
  /** All must match (AND). Empty = always visible. */
  conditions: QuestionnaireCondition[];
};

export type QuestionnaireStep = {
  id: number;
  title: string;
  lede: string;
};

export type QuestionnairePayload = {
  steps: QuestionnaireStep[];
  questions: QuestionnaireQuestion[];
};

function asText(value: AnswerValue | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function asList(value: AnswerValue | undefined) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function isFileAnswerList(value: AnswerValue | undefined): value is FileAnswer[] {
  return Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null && "path" in item);
}

/** Build wizard steps from DB questions (category + step number). */
export function buildQuestionnaireSteps(questions: QuestionnaireQuestion[]): QuestionnaireStep[] {
  const byStep = new Map<number, { title: string; order: number }>();
  for (const question of questions) {
    const existing = byStep.get(question.step);
    if (!existing || question.sortOrder < existing.order) {
      byStep.set(question.step, {
        title: question.category.trim() || `Step ${question.step}`,
        order: question.sortOrder,
      });
    }
  }
  return [...byStep.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, meta]) => ({
      id,
      title: meta.title,
      lede: "Answer only what applies. Related fields appear when you choose a matching option.",
    }));
}

export function toQuestionnaireQuestions(definitions: QuestionDefinition[]): QuestionnaireQuestion[] {
  const byId = new Map(definitions.map((question) => [question.id, question]));
  return definitions
    .filter((question) => question.active)
    .sort((a, b) => a.step - b.step || a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
    .map((question) => {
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
      const conditions: QuestionnaireCondition[] = question.conditions
        .map((rule) => {
          const depends = byId.get(rule.dependsOnQuestionId);
          const key = rule.dependsOnKey || depends?.key;
          if (!key) return null;
          return {
            key,
            operator: rule.operator,
            value: rule.expectedValue,
          };
        })
        .filter((rule): rule is QuestionnaireCondition => Boolean(rule));

      return {
        id: question.id,
        key: question.key,
        label: question.label,
        help: question.help,
        placeholder: question.placeholder,
        category: question.category,
        answerType: question.answerType,
        required: question.required,
        sortOrder: question.sortOrder,
        step: question.step,
        options,
        conditions,
      };
    });
}

export function isQuestionnaireQuestionVisible(question: QuestionnaireQuestion, answers: Answers) {
  if (!question.conditions.length) return true;
  return question.conditions.every((rule) =>
    conditionMatches({ key: rule.key, operator: rule.operator, expectedValue: rule.value }, answers),
  );
}

export function visibleQuestionnaireQuestions(
  questions: QuestionnaireQuestion[],
  answers: Answers,
  step?: number,
) {
  return questions.filter((question) => {
    if (typeof step === "number" && question.step !== step) return false;
    return isQuestionnaireQuestionVisible(question, answers);
  });
}

/**
 * Drop answers for questions that are no longer visible.
 * Keeps pricing and validation from using stale conditional answers.
 */
export function pruneHiddenAnswers(questions: QuestionnaireQuestion[], answers: Answers): Answers {
  const next: Answers = { ...answers };
  let changed = false;
  for (const question of questions) {
    if (isQuestionnaireQuestionVisible(question, answers)) continue;
    if (next[question.key] === undefined) continue;
    delete next[question.key];
    changed = true;
  }
  // Re-run once: hiding A may hide B which depended on A, etc.
  if (changed) {
    const again = pruneHiddenAnswers(questions, next);
    return again;
  }
  return next;
}

export function displayQuestionnaireAnswer(question: QuestionnaireQuestion, answers: Answers) {
  const value = answers[question.key];
  if (question.answerType === "file") {
    if (!isFileAnswerList(value) || value.length === 0) return "No files yet";
    return value.map((file) => file.name).join(", ");
  }
  if (question.answerType === "multiselect") {
    const selected = asList(value);
    if (!selected.length) return "—";
    return selected
      .map((item) => question.options.find((option) => option.value === item)?.label ?? item)
      .join(", ");
  }
  const text = asText(value);
  if (!text) return "—";
  return question.options.find((option) => option.value === text)?.label ?? text;
}

export function validateQuestionnaireStep(
  questions: QuestionnaireQuestion[],
  step: number,
  answers: Answers,
) {
  for (const question of visibleQuestionnaireQuestions(questions, answers, step)) {
    const message = invalidQuestionnaireMessage(question, answers);
    if (message) return message;
  }
  return null;
}

export function validateQuestionnaire(questions: QuestionnaireQuestion[], answers: Answers) {
  const steps = [...new Set(questions.map((question) => question.step))].sort((a, b) => a - b);
  for (const step of steps) {
    const message = validateQuestionnaireStep(questions, step, answers);
    if (message) return message;
  }
  return null;
}

function invalidQuestionnaireMessage(question: QuestionnaireQuestion, answers: Answers) {
  const value = answers[question.key];
  if (question.answerType === "file") return null;
  if (question.answerType === "multiselect") {
    const selected = asList(value);
    if (question.required && selected.length === 0) {
      return `Choose at least one option for “${question.label}”.`;
    }
    return null;
  }
  const text = asText(value);
  if (question.key === "confirm_accurate" && text !== "yes") {
    return "Confirm the brief is ready to send.";
  }
  if (question.required && !text) return `Add ${question.label.toLowerCase()}.`;
  if (!text) return null;
  if (question.answerType === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    return "Enter a valid email address.";
  }
  if (question.answerType === "tel" && !/^[0-9]{8,15}$/.test(text.replace(/\D/g, ""))) {
    return "Enter a phone number with 8 to 15 digits.";
  }
  if (question.answerType === "number" && !Number.isFinite(Number(text.replace(/[^0-9.-]/g, "")))) {
    return `Enter a number for “${question.label}”.`;
  }
  if (
    (question.answerType === "select" ||
      question.answerType === "boolean" ||
      question.answerType === "budget") &&
    !question.options.some((option) => option.value === text)
  ) {
    return `Choose an option for “${question.label}”.`;
  }
  return null;
}

export function questionnaireReviewGroups(questions: QuestionnaireQuestion[], answers: Answers) {
  const visible = visibleQuestionnaireQuestions(questions, answers);
  const groups = new Map<number, { label: string; value: string }[]>();
  for (const question of visible) {
    if (question.key === "confirm_accurate") continue;
    const rows = groups.get(question.step) ?? [];
    rows.push({ label: question.label, value: displayQuestionnaireAnswer(question, answers) });
    groups.set(question.step, rows);
  }
  return [...groups.entries()].map(([step, rows]) => ({ step, rows }));
}
