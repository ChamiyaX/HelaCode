"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Typography";
import { DynamicQuestionField } from "@/components/onboarding/DynamicQuestionField";
import { EstimatePanel } from "@/components/onboarding/EstimatePanel";
import { SubmissionSuccess } from "@/components/onboarding/SubmissionSuccess";
import type { SubmissionEstimate } from "@/lib/pricing/submission";
import { toSubmissionEstimate } from "@/lib/pricing/submission";
import type { ProjectEstimate } from "@/lib/pricing/types";
import type { Answers, FileAnswer } from "@/lib/onboarding/types";
import {
  pruneHiddenAnswers,
  questionnaireReviewGroups,
  validateQuestionnaireStep,
  visibleQuestionnaireQuestions,
  type QuestionnairePayload,
  type QuestionnaireQuestion,
  type QuestionnaireStep,
} from "@/lib/questions/questionnaire";

const STORAGE_KEY = "helacode-onboarding-token";
const SUCCESS_KEY = "helacode-onboarding-success";

type Draft = {
  token: string;
  reference: string;
  step: number;
  submitted: boolean;
  answers: Answers;
  phone?: string;
  estimate?: SubmissionEstimate;
  portalAccessCode?: string;
};

type SuccessBlob = {
  reference: string;
  phone: string;
  estimate?: SubmissionEstimate;
  portalAccessCode?: string;
};

function readSuccessBlob(): SuccessBlob | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SUCCESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SuccessBlob;
    if (!parsed?.reference || typeof parsed.reference !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSuccessBlob(blob: SuccessBlob) {
  try {
    window.sessionStorage.setItem(SUCCESS_KEY, JSON.stringify(blob));
  } catch {
    /* private mode / quota — success UI still works in memory */
  }
}

const emptyEstimate: ProjectEstimate = {
  currency: "LKR",
  lines: [],
  subtotal: 0,
  total: null,
  isCustomQuote: false,
  hasEstimate: false,
};

export function OnboardingWizard() {
  const reduceMotion = useReducedMotion();
  const startedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [token, setToken] = useState("");
  const [reference, setReference] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [phone, setPhone] = useState("");
  const [submissionEstimate, setSubmissionEstimate] = useState<SubmissionEstimate | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [estimate, setEstimate] = useState<ProjectEstimate>(emptyEstimate);
  const [portalAccessCode, setPortalAccessCode] = useState("");
  const [steps, setSteps] = useState<QuestionnaireStep[]>([]);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    startedAt.current = Date.now();

    async function boot() {
      try {
        const questionsRes = await fetch("/api/questions");
        const questionnaire = (await questionsRes.json()) as QuestionnairePayload & {
          ok?: boolean;
          error?: string;
        };
        if (
          !questionsRes.ok ||
          !questionnaire.ok ||
          !Array.isArray(questionnaire.questions) ||
          !questionnaire.questions.length
        ) {
          setLoadError(questionnaire.error ?? "The questionnaire could not be loaded.");
          return;
        }
        setSteps(questionnaire.steps);
        setQuestions(questionnaire.questions);

        const success = readSuccessBlob();
        if (success) {
          setReference(success.reference);
          setPhone(success.phone ?? "");
          setSubmitted(true);
          if (success.estimate) setSubmissionEstimate(success.estimate);
          if (success.portalAccessCode) setPortalAccessCode(success.portalAccessCode);
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }

        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (!saved) return;

        const draftRes = await fetch(`/api/onboarding?token=${encodeURIComponent(saved)}`);
        const draft = (await draftRes.json()) as Draft & { ok?: boolean };
        if (!draftRes.ok || !draft.ok || draft.submitted || !draft.token) {
          window.localStorage.removeItem(STORAGE_KEY);
          if (draft.submitted && draft.reference) {
            setReference(draft.reference);
            setSubmitted(true);
            if (draft.estimate) setSubmissionEstimate(draft.estimate);
            if (typeof draft.phone === "string") setPhone(draft.phone);
            const cached = readSuccessBlob();
            if (cached?.reference === draft.reference && cached.portalAccessCode) {
              setPortalAccessCode(cached.portalAccessCode);
              if (cached.phone) setPhone(cached.phone);
              if (cached.estimate) setSubmissionEstimate(cached.estimate);
            }
          }
          return;
        }
        setToken(draft.token);
        setReference(draft.reference);
        setStep(draft.step || 1);
        setAnswers(pruneHiddenAnswers(questionnaire.questions, draft.answers ?? {}));
        setSubmitted(false);
        if (typeof draft.phone === "string") setPhone(draft.phone);
        if (draft.estimate) setSubmissionEstimate(draft.estimate);
      } catch {
        setLoadError("The questionnaire could not be loaded.");
      } finally {
        setReady(true);
      }
    }

    void boot();
  }, []);

  useEffect(() => {
    if (!ready || submitted || !questions.length) return;
    const handle = window.setTimeout(() => {
      void fetch("/api/pricing/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      })
        .then(async (response) => {
          const result = (await response.json()) as { ok?: boolean; estimate?: ProjectEstimate };
          if (response.ok && result.ok && result.estimate) setEstimate(result.estimate);
        })
        .catch(() => undefined);
    }, 280);
    return () => window.clearTimeout(handle);
  }, [answers, ready, submitted, questions.length]);

  const stepCount = useMemo(() => {
    const fromQuestions = questions.map((question) => question.step);
    const fromSteps = steps.map((item) => item.id);
    return Math.max(1, ...fromQuestions, ...fromSteps);
  }, [questions, steps]);
  const current = steps.find((item) => item.id === step) ?? {
    id: step,
    title: questions.find((question) => question.step === step)?.category || `Step ${step}`,
    lede: "Answer the questions that apply to your project.",
  };
  const stepQuestions = useMemo(
    () => visibleQuestionnaireQuestions(questions, answers, step),
    [questions, answers, step],
  );
  const reviewGroups = useMemo(
    () => questionnaireReviewGroups(questions, answers),
    [questions, answers],
  );
  const isReviewStep = step === stepCount && stepCount > 1;

  function applyAnswers(updater: (current: Answers) => Answers) {
    setAnswers((current) => pruneHiddenAnswers(questions, updater(current)));
  }

  function remember(draft: Draft) {
    setToken(draft.token);
    setReference(draft.reference);
    setStep(draft.step);
    setAnswers(pruneHiddenAnswers(questions, draft.answers ?? {}));
    setSubmitted(draft.submitted);
    const nextPhone =
      typeof draft.phone === "string"
        ? draft.phone
        : typeof answers.phone === "string"
          ? answers.phone
          : phone;
    if (typeof draft.phone === "string") setPhone(draft.phone);
    if (draft.estimate) setSubmissionEstimate(draft.estimate);
    if (draft.portalAccessCode) setPortalAccessCode(draft.portalAccessCode);
    if (draft.submitted) {
      window.localStorage.removeItem(STORAGE_KEY);
      writeSuccessBlob({
        reference: draft.reference,
        phone: nextPhone,
        estimate: draft.estimate,
        portalAccessCode: draft.portalAccessCode,
      });
    } else if (!draft.token) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, draft.token);
    }
  }

  async function persist(intent: "save" | "continue" | "back" | "submit") {
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token || undefined,
          step,
          answers,
          intent,
          startedAt: startedAt.current,
          website: honeypot.current?.value ?? "",
        }),
      });
      const result = (await response.json()) as Draft & { ok?: boolean; error?: string; saved?: boolean };
      if (result.saved === false) return true;
      if (!response.ok || !result.ok) {
        setError(result.error ?? "The brief could not be saved.");
        return false;
      }
      remember(result);
      if (intent === "save") setNotice(`Progress saved. Reference ${result.reference}.`);
      return true;
    } catch {
      setError("The connection dropped. Please try again.");
      return false;
    } finally {
      setPending(false);
    }
  }

  async function onNext() {
    const message = validateQuestionnaireStep(questions, step, answers);
    if (message) {
      setError(message);
      return;
    }
    const intent = step === stepCount ? "submit" : "continue";
    await persist(intent);
  }

  async function onBack() {
    if (step === 1) return;
    setError("");
    const ok = await persist("back");
    if (!ok) setStep((value) => Math.max(1, value - 1));
  }

  function setText(key: string, value: string) {
    applyAnswers((current) => ({ ...current, [key]: value }));
  }

  function toggleMulti(question: QuestionnaireQuestion, value: string) {
    applyAnswers((current) => {
      const selected = Array.isArray(current[question.key]) ? (current[question.key] as string[]) : [];
      const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
      return { ...current, [question.key]: next };
    });
  }

  async function upload(question: QuestionnaireQuestion, list: File[]) {
    const files = [...list];
    if (!files.length) return;
    
    setPending(true);
    setError("");
    
    try {
      let currentToken = token;
      
      if (!currentToken) {
        const saveResponse = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: undefined,
            step,
            answers,
            intent: "save",
            startedAt: startedAt.current,
            website: honeypot.current?.value ?? "",
          }),
        });
        const saveResult = (await saveResponse.json()) as Draft & { ok?: boolean; error?: string };
        if (!saveResponse.ok || !saveResult.ok || !saveResult.token) {
          setError("Please fill in your details first, then upload the file.");
          return;
        }
        remember(saveResult);
        currentToken = saveResult.token;
      } else {
        const saveResponse = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: currentToken,
            step,
            answers,
            intent: "save",
            startedAt: startedAt.current,
            website: honeypot.current?.value ?? "",
          }),
        });
        const saveResult = (await saveResponse.json()) as Draft & { ok?: boolean; error?: string };
        if (saveResponse.ok && saveResult.ok) {
          remember(saveResult);
          currentToken = saveResult.token || currentToken;
        }
      }
      
      for (const file of files) {
        const body = new FormData();
        body.set("file", file);
        body.set("token", currentToken);
        body.set("field", question.key);
        const response = await fetch("/api/onboarding/upload", { method: "POST", body });
        const result = (await response.json()) as { ok?: boolean; error?: string; files?: FileAnswer[] };
        if (!response.ok || !result.ok || !result.files) {
          setError(result.error ?? "The file could not be uploaded.");
          break;
        }
        applyAnswers((current) => ({ ...current, [question.key]: result.files! }));
      }
    } catch {
      setError("The file could not be uploaded.");
    } finally {
      setPending(false);
    }
  }

  async function removeFile(question: QuestionnaireQuestion, path: string) {
    if (!token) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/onboarding/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, field: question.key, path }),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string; files?: FileAnswer[] };
      if (!response.ok || !result.ok || !result.files) {
        setError(result.error ?? "The file could not be removed.");
        return;
      }
      applyAnswers((current) => ({ ...current, [question.key]: result.files! }));
    } catch {
      setError("The file could not be removed.");
    } finally {
      setPending(false);
    }
  }

  if (!ready) {
    return <p className="text-sm text-cool">Loading your brief…</p>;
  }

  if (loadError || !questions.length) {
    return (
      <div className="max-w-xl border-t border-white/10 pt-8" role="alert">
        <p className="text-sm text-red-300">{loadError || "No active questions are configured yet."}</p>
        <p className="mt-3 text-sm leading-relaxed text-cool">
          You can still send a message and HelaCode will take the brief from there.
        </p>
        <div className="mt-6">
          <Button href="/contact">Send a message</Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    const phoneShown = phone || (typeof answers.phone === "string" ? answers.phone : "");
    const cost = submissionEstimate ?? toSubmissionEstimate(estimate);
    return (
      <SubmissionSuccess
        reference={reference}
        phone={phoneShown}
        estimate={cost}
        accessCode={portalAccessCode}
      />
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_min(20rem,32%)] lg:items-start lg:gap-10">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-gold">
            Step {step} of {stepCount}
          </p>
          <p className="max-w-full truncate text-sm text-cool sm:max-w-[60%]">{current.title}</p>
        </div>
        <div
          className="mt-4 h-px bg-white/10"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={stepCount}
          aria-valuenow={step}
          aria-label={`Step ${step} of ${stepCount}`}
        >
          <div className="h-px bg-gold transition-[width] duration-300" style={{ width: `${(step / stepCount) * 100}%` }} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10"
          >
            <Heading as="h2" size="lg">
              {current.title}
            </Heading>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-cool">{current.lede}</p>

            <div className="mt-8 lg:hidden">
              <EstimatePanel estimate={estimate} compact />
            </div>

            {isReviewStep ? (
              <div className="mt-10 space-y-8">
                {reviewGroups
                  .filter((group) => group.step < stepCount)
                  .map((group) => {
                    const title =
                      steps.find((item) => item.id === group.step)?.title ??
                      questions.find((question) => question.step === group.step)?.category ??
                      `Step ${group.step}`;
                    return (
                      <section key={group.step}>
                        <h3 className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-gold">{title}</h3>
                        <dl className="mt-4 divide-y divide-white/[0.06] border-y border-white/[0.06]">
                          {group.rows.map((row) => (
                            <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[0.8fr_1.2fr] sm:gap-6">
                              <dt className="text-sm text-cool">{row.label}</dt>
                              <dd className="text-sm text-soft">{row.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    );
                  })}
              </div>
            ) : null}

            <div className="mt-10 space-y-10">
              {stepQuestions.map((question) => (
                <DynamicQuestionField
                  key={question.id}
                  question={question}
                  answers={answers}
                  pending={pending}
                  onText={setText}
                  onToggleMulti={toggleMulti}
                  onUpload={upload}
                  onRemoveFile={removeFile}
                />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
          <label>
            Website
            <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {error ? (
          <p className="mt-8 text-sm text-red-300" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="mt-8 text-sm text-emerald-300">{notice}</p> : null}

        <div className="sticky bottom-0 z-20 mt-12 -mx-1 flex flex-col gap-2 border-t border-white/10 bg-obsidian/95 px-1 py-4 backdrop-blur-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          {step > 1 ? (
            <Button type="button" variant="secondary" onClick={() => void onBack()} disabled={pending}>
              Back
            </Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={() => void persist("save")} disabled={pending}>
            {pending ? "Saving…" : "Save progress"}
          </Button>
          <Button type="button" className="sm:ml-auto" onClick={() => void onNext()} disabled={pending}>
            {step === stepCount ? "Submit brief" : "Next"}
          </Button>
        </div>
      </div>

      <div className="sticky top-28 mt-10 hidden lg:block">
        <EstimatePanel estimate={estimate} />
      </div>
    </div>
  );
}
