export type AnswerValue = string | string[] | FileAnswer[];

export type Answers = Record<string, AnswerValue>;

export type FileAnswer = {
  path: string;
  name: string;
};

export type ShowOp = "eq" | "neq" | "in" | "notIn" | "includes" | "gt" | "lt";

export type ShowWhen = {
  key: string;
  op: ShowOp;
  value?: string;
  values?: string[];
};

export type QuestionOption = {
  value: string;
  label: string;
  detail?: string;
  showWhen?: ShowWhen[];
};

export type QuestionType = "text" | "email" | "tel" | "textarea" | "single" | "multi" | "boolean" | "files";

export type OnboardingQuestion = {
  key: string;
  step: number;
  label: string;
  hint?: string;
  type: QuestionType;
  required?: boolean;
  mustBeYes?: boolean;
  placeholder?: string;
  options?: QuestionOption[];
  showWhen?: ShowWhen[];
};

export type OnboardingStep = {
  id: number;
  title: string;
  lede: string;
};

export const onboardingSteps: OnboardingStep[] = [
  {
    id: 1,
    title: "Basic information",
    lede: "Who the project is for, and how I should reach you.",
  },
  {
    id: 2,
    title: "Project type",
    lede: "Choose the closest fit. Later questions follow this choice.",
  },
  {
    id: 3,
    title: "Website requirements",
    lede: "Only what this kind of project needs. Unrelated questions stay hidden.",
  },
  {
    id: 4,
    title: "Design preferences",
    lede: "The look you want, and any sites that already feel right.",
  },
  {
    id: 5,
    title: "Content",
    lede: "What you already have, and what you want me to prepare.",
  },
  {
    id: 6,
    title: "Features",
    lede: "Choose the tools the site should include.",
  },
  {
    id: 7,
    title: "Domain and hosting",
    lede: "Where the site will live, and the email that should go with it.",
  },
  {
    id: 8,
    title: "Budget",
    lede: "A range is enough. This is a guide for the quotation, not a final price.",
  },
  {
    id: 9,
    title: "Timeline",
    lede: "When you would like the first version ready.",
  },
  {
    id: 10,
    title: "Final review",
    lede: "Check the brief before it is sent. You can go back and change anything.",
  },
];

export const ONBOARDING_STEP_COUNT = onboardingSteps.length;
