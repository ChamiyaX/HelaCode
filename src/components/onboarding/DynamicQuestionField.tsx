"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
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
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const selected = answers[question.key];
  
  // Debug: log selected files
  if (question.answerType === "file" && selected) {
    console.log("[file-field]", question.key, "selected:", selected, "isFileList:", isFileAnswerList(selected));
  }
  const selectedValues =
    Array.isArray(selected) && selected.every((item) => typeof item === "string") ? selected : [];
  const textValue = typeof selected === "string" ? selected : "";
  const choiceTypes = question.answerType === "select" || question.answerType === "boolean" || question.answerType === "budget" || question.answerType === "multiselect";
  const rich = question.options.some((option) => option.detail);
  
  const handleFileUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const names = Array.from(files).map(f => f.name);
    setUploadingFiles(names);
    await onUpload(question, files);
    setUploadingFiles([]);
  };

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
          <label className={cn(
            "group relative flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] px-4 py-4 transition-colors",
            pending ? "pointer-events-none opacity-60" : "hover:border-gold/40 hover:bg-gold/[0.03]"
          )}>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
              disabled={pending}
              className="sr-only"
              onChange={(event) => {
                void handleFileUpload(event.target.files);
                event.target.value = "";
              }}
            />
            <div className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors",
              pending ? "bg-gold/20" : "bg-maroon/80 group-hover:bg-maroon"
            )}>
              {pending ? (
                <svg className="h-5 w-5 animate-spin text-gold" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="h-5 w-5 text-soft" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-soft">
                {pending ? "Uploading..." : "Choose Files"}
              </p>
              <p className="text-xs text-cool">
                {pending ? "Please wait while your file is being uploaded" : "Click to select files"}
              </p>
            </div>
          </label>
          
          {/* Uploading animation */}
          <AnimatePresence>
            {pending && uploadingFiles.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 overflow-hidden"
              >
                {uploadingFiles.map((name) => (
                  <div key={name} className="flex items-center gap-3 rounded-lg bg-gold/10 px-4 py-3">
                    <svg className="h-4 w-4 animate-spin text-gold" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span className="min-w-0 flex-1 truncate text-sm text-gold">{name}</span>
                    <span className="text-xs text-gold/70">Uploading...</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Uploaded files list */}
          <AnimatePresence mode="popLayout">
            {isFileAnswerList(selected) && selected.length > 0 && (
              <motion.ul
                key={`files-${selected.length}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-3 space-y-2"
              >
                {selected.map((file: FileAnswer, index: number) => (
                  <motion.li
                    key={file.path}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-4 py-3 text-sm"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20">
                      <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    </div>
                    <span className="min-w-0 flex-1 truncate text-soft">{file.name}</span>
                    <button
                      type="button"
                      disabled={pending}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cool transition-colors hover:bg-red-500/20 hover:text-red-400 disabled:opacity-50"
                      onClick={() => void onRemoveFile(question, file.path)}
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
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
