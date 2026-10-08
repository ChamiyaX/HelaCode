export const answerTypes = [
  "text",
  "textarea",
  "number",
  "select",
  "multiselect",
  "boolean",
  "budget",
  "date",
  "file",
  "email",
  "tel",
] as const;

export type AnswerType = (typeof answerTypes)[number];

export const answerTypeLabels: Record<AnswerType, string> = {
  text: "Text",
  textarea: "Textarea",
  number: "Number",
  select: "Single Select",
  multiselect: "Multiple Select",
  boolean: "Yes/No",
  budget: "Budget",
  date: "Date",
  file: "File Upload",
  email: "Email",
  tel: "Phone",
};

export const conditionOperators = ["eq", "neq", "includes", "in", "not_in", "gt", "lt"] as const;
export type ConditionOperator = (typeof conditionOperators)[number];

export const conditionOperatorLabels: Record<ConditionOperator, string> = {
  eq: "equals",
  neq: "does not equal",
  includes: "includes",
  in: "is one of",
  not_in: "is not one of",
  gt: "greater than",
  lt: "less than",
};

export type QuestionOptionInput = {
  label: string;
  value: string;
  sortOrder?: number;
};

export type QuestionConditionInput = {
  dependsOnQuestionId: string;
  dependsOnKey?: string;
  dependsOnLabel?: string;
  operator: ConditionOperator;
  expectedValue: string;
};

export type QuestionDefinition = {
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
  active: boolean;
  options: QuestionOptionInput[];
  conditions: QuestionConditionInput[];
  createdAt?: string;
  updatedAt?: string;
};

export type QuestionInput = {
  key?: string;
  label: string;
  help?: string;
  placeholder?: string;
  category: string;
  answerType: AnswerType;
  required: boolean;
  sortOrder: number;
  step: number;
  active: boolean;
  options?: QuestionOptionInput[];
  conditions?: QuestionConditionInput[];
};

export const defaultQuestionCategories = [
  "Basic information",
  "Project type",
  "Website requirements",
  "Design preferences",
  "Content",
  "Features",
  "Domain and hosting",
  "Budget",
  "Timeline",
  "Final review",
] as const;

export function isAnswerType(value: string): value is AnswerType {
  return (answerTypes as readonly string[]).includes(value);
}

export function isConditionOperator(value: string): value is ConditionOperator {
  return (conditionOperators as readonly string[]).includes(value);
}

export function answerTypeNeedsOptions(type: AnswerType) {
  return type === "select" || type === "multiselect" || type === "boolean" || type === "budget";
}

export function slugifyQuestionKey(label: string) {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "question";
}
