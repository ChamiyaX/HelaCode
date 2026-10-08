import { onboardingQuestions, questionByKey as staticQuestionByKey } from "@/lib/onboarding/catalog";
import type { AnswerValue, Answers, FileAnswer, OnboardingQuestion, QuestionOption, ShowWhen } from "@/lib/onboarding/types";
import { ONBOARDING_STEP_COUNT } from "@/lib/onboarding/types";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asText(value: AnswerValue | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function asList(value: AnswerValue | undefined) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function isFileAnswerList(value: AnswerValue | undefined): value is FileAnswer[] {
  return Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null && "path" in item);
}

function ruleMatches(rule: ShowWhen, answers: Answers) {
  const value = answers[rule.key];
  if (rule.op === "includes") {
    return asList(value).includes(rule.value ?? "");
  }
  const text = asText(value);
  if (rule.op === "eq") return text === rule.value;
  if (rule.op === "neq") return text !== rule.value;
  if (rule.op === "in") return (rule.values ?? []).includes(text);
  if (rule.op === "notIn") return text.length > 0 && !(rule.values ?? []).includes(text);
  if (rule.op === "gt" || rule.op === "lt") {
    const left = Number(text.replace(/[^0-9.-]/g, ""));
    const right = Number((rule.value ?? "").replace(/[^0-9.-]/g, ""));
    if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
    return rule.op === "gt" ? left > right : left < right;
  }
  return false;
}

export function isShown(question: { showWhen?: ShowWhen[] }, answers: Answers) {
  if (!question.showWhen?.length) return true;
  return question.showWhen.every((rule) => ruleMatches(rule, answers));
}

export function visibleOptions(question: OnboardingQuestion, answers: Answers) {
  return (question.options ?? []).filter((option) => isShown(option, answers));
}

export function questionsForStep(step: number, answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  return catalog.filter((question) => question.step === step && isShown(question, answers));
}

export function visibleQuestions(answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  return catalog.filter((question) => isShown(question, answers));
}

function optionLabel(option: QuestionOption) {
  return option.label;
}

export function displayAnswer(question: OnboardingQuestion, answers: Answers) {
  const value = answers[question.key];
  if (question.type === "files") {
    if (!isFileAnswerList(value) || value.length === 0) return "No files yet";
    return value.map((file) => file.name).join(", ");
  }
  if (question.type === "multi") {
    const selected = asList(value);
    if (!selected.length) return "—";
    const labels = visibleOptions(question, answers);
    return selected
      .map((item) => labels.find((option) => option.value === item)?.label ?? item)
      .join(", ");
  }
  const text = asText(value);
  if (!text) return "—";
  const match = visibleOptions(question, answers).find((option) => option.value === text);
  return match ? optionLabel(match) : text;
}

export function reviewGroups(answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  const groups = new Map<number, { label: string; value: string }[]>();
  for (const question of visibleQuestions(answers, catalog)) {
    if (question.key === "confirm_accurate") continue;
    const rows = groups.get(question.step) ?? [];
    rows.push({ label: question.label, value: displayAnswer(question, answers) });
    groups.set(question.step, rows);
  }
  return [...groups.entries()].map(([step, rows]) => ({ step, rows }));
}

function invalidMessage(question: OnboardingQuestion, answers: Answers) {
  const value = answers[question.key];
  if (question.type === "files") return null;
  if (question.type === "multi") {
    const selected = asList(value).filter((item) => visibleOptions(question, answers).some((option) => option.value === item));
    if (question.required && selected.length === 0) return `Choose at least one option for “${question.label}”.`;
    return null;
  }
  const text = asText(value);
  if (question.mustBeYes && text !== "yes") return "Confirm the brief is ready to send.";
  if (question.required && !text) return `Add ${question.label.toLowerCase()}.`;
  if (!text) return null;
  if (question.type === "email" && !emailPattern.test(text)) return "Enter a valid email address.";
  if (question.type === "tel" && !/^[0-9]{8,15}$/.test(text.replace(/\D/g, ""))) {
    return "Enter a phone number with 8 to 15 digits.";
  }
  if ((question.type === "single" || question.type === "boolean") && !visibleOptions(question, answers).some((option) => option.value === text)) {
    return `Choose an option for “${question.label}”.`;
  }
  return null;
}

export function maxStep(catalog: OnboardingQuestion[] = onboardingQuestions) {
  const steps = catalog.map((question) => question.step);
  return steps.length ? Math.max(...steps, ONBOARDING_STEP_COUNT) : ONBOARDING_STEP_COUNT;
}

export function validateStep(step: number, answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  const last = maxStep(catalog);
  if (step < 1 || step > last) return "That step is not part of the brief.";
  for (const question of questionsForStep(step, answers, catalog)) {
    const message = invalidMessage(question, answers);
    if (message) return message;
  }
  return null;
}

export function validateBrief(answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  const last = maxStep(catalog);
  for (let step = 1; step <= last; step += 1) {
    const message = validateStep(step, answers, catalog);
    if (message) return message;
  }
  return null;
}

export function sanitizeAnswers(input: unknown, catalog: OnboardingQuestion[] = onboardingQuestions): Answers {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const source = input as Record<string, unknown>;
  const byKey = new Map(catalog.map((question) => [question.key, question]));
  const clean: Answers = {};
  for (const question of catalog) {
    if (question.type === "files") continue;
    const raw = source[question.key];
    if (question.type === "multi") {
      if (!Array.isArray(raw)) continue;
      const optionValues = new Set((question.options ?? []).map((option) => option.value));
      clean[question.key] = raw
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => optionValues.has(item))
        .slice(0, 24);
      continue;
    }
    if (typeof raw !== "string") continue;
    clean[question.key] = raw.trim().slice(0, 4000);
  }
  for (const question of catalog) {
    if (question.type !== "multi") continue;
    const selected = asList(clean[question.key]);
    const allowed = new Set(visibleOptions(question, clean).map((option) => option.value));
    clean[question.key] = selected.filter((item) => allowed.has(item));
  }
  return Object.fromEntries(
    Object.entries(clean).filter(([key]) => {
      const question = byKey.get(key) ?? staticQuestionByKey.get(key);
      return question ? isShown(question, clean) : false;
    }),
  );
}

export function projectBriefSummary(answers: Answers, catalog: OnboardingQuestion[] = onboardingQuestions) {
  const byKey = new Map(catalog.map((question) => [question.key, question]));
  const type = byKey.get("project_type") ?? staticQuestionByKey.get("project_type");
  const typeLabel = type ? displayAnswer(type, answers) : "";
  const purpose = asText(answers.website_purpose);
  return [typeLabel, purpose].filter((line) => line && line !== "—").join("\n\n").slice(0, 4000);
}

export { asList, asText };
