"use client";

import { cn } from "@/lib/cn";
import type { Answers, FileAnswer } from "@/lib/onboarding/types";
import { isFileAnswerList, type QuestionnaireQuestion } from "@/lib/questions/questionnaire";

const fieldClass =
  "mt-2 min-h-12 w-full border-0 border-b border-white/10 bg-transparent py-3 text-base text-soft outline-none transition-colors placeholder:text-muted focus:border-gold";

export function DynamicQuestionField({
  question,
  answers,
  pending,
  onText,
  onToggleMulti,
  onUpload,
  onRemoveFile,
}: {
  question: QuestionnaireQuestion;
  answers: Answers;
  pending: boolean;
  onText: (key: string, value: string) => void;
  onToggleMulti: (question: QuestionnaireQuestion, value: string) => void;
  onUpload: (question: QuestionnaireQuestion, list: FileList | null) => void;
  onRemoveFile: (question: QuestionnaireQuestion, path: string) => void;
}) {
  const selected = answers[question.key];
  const selectedValues =
    Array.isArray(selected) && selected.every((item) => typeof item === "string") ? selected : [];
  const textValue = typeof selected === "string" ? selected : "";
  const choiceTypes = question.answerType === "select" || question.answerType === "boolean" || question.answerType === "budget" || question.answerType === "multiselect";
  const rich = question.options.some((option) => option.detail);

  return (
    <fieldset>
      <legend className="text-sm font-medium text-soft">{question.label}</legend>
      {question.help ? <p className="mt-1 text-sm text-cool">{question.help}</p> : null}

      {question.answerType === "textarea" ? (
        <textarea
          className={cn(fieldClass, "min-h-28 resize-y")}
          placeholder={question.placeholder}
          value={textValue}
          onChange={(event) => onText(question.key, event.target.value)}
        />
      ) : null}

      {question.answerType === "text" ||
      question.answerType === "email" ||
      question.answerType === "tel" ||
      question.answerType === "number" ||
      question.answerType === "date" ? (
        <input
          className={fieldClass}
          type={
            question.answerType === "tel"
              ? "tel"
              : question.answerType === "email"
                ? "email"
                : question.answerType === "number"
                  ? "number"
                  : question.answerType === "date"
                    ? "date"
                    : "text"
          }
          inputMode={question.answerType === "tel" ? "tel" : question.answerType === "number" ? "decimal" : undefined}
          autoComplete={
            question.answerType === "email" ? "email" : question.answerType === "tel" ? "tel" : undefined
          }
          placeholder={question.placeholder}
          value={textValue}
          onChange={(event) => onText(question.key, event.target.value)}
        />
      ) : null}

      {question.answerType === "file" ? (
        <div className="mt-3">
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            disabled={pending}
            className="block w-full text-sm text-cool file:mr-4 file:rounded-full file:border-0 file:bg-maroon file:px-4 file:py-2 file:text-sm file:text-soft"
            onChange={(event) => {
              void onUpload(question, event.target.files);
              event.target.value = "";
            }}
          />
          {isFileAnswerList(selected) && selected.length ? (
            <ul className="mt-3 space-y-2">
              {selected.map((file: FileAnswer) => (
                <li key={file.path} className="flex items-center justify-between gap-3 text-sm text-soft">
                  <span className="min-w-0 truncate">{file.name}</span>
                  <button
                    type="button"
                    className="inline-flex min-h-11 shrink-0 items-center px-2 text-cool hover:text-gold"
                    onClick={() => void onRemoveFile(question, file.path)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {choiceTypes && question.options.length ? (
        <div
          className={cn(
            "mt-4 grid gap-3",
            rich ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3",
          )}
        >
          {question.options.map((option) => {
            const active =
              question.answerType === "multiselect"
                ? selectedValues.includes(option.value)
                : textValue === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (question.answerType === "multiselect") onToggleMulti(question, option.value);
                  else onText(question.key, option.value);
                }}
                className={cn(
                  "min-h-12 rounded-2xl border px-4 py-3.5 text-left transition-colors",
                  active ? "border-gold bg-gold/10 text-soft" : "border-white/10 text-soft hover:border-white/25",
                )}
              >
                <span className="block text-sm font-medium leading-snug">{option.label}</span>
                {option.detail ? <span className="mt-1 block text-sm leading-snug text-cool">{option.detail}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </fieldset>
  );
}
