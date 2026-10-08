import { randomBytes } from "crypto";
import { onboardingQuestions } from "@/lib/onboarding/catalog";
import {
  isFileAnswerList,
  isShown,
  maxStep,
  projectBriefSummary,
  questionsForStep,
  sanitizeAnswers,
  validateBrief,
  validateStep,
  visibleQuestions,
} from "@/lib/onboarding/engine";
import type { Answers, FileAnswer, OnboardingQuestion } from "@/lib/onboarding/types";
import { evaluateEstimate } from "@/lib/pricing/engine";
import { toSubmissionEstimate, type SubmissionEstimate } from "@/lib/pricing/submission";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { newId } from "@/lib/id";
import { normalizeLoginPhone } from "@/server/portal/login";
import { listActivePricingRules } from "@/server/pricing/rules";
import { logProjectActivity } from "@/server/projects/activity";
import { loadActiveOnboardingCatalog, resolveQuestionIdsByKey } from "@/server/questions/store";

const tokenPattern = /^[a-f0-9]{64}$/;
const FILE_LIMIT = 6;
const STATUS_DRAFT = "onboarding";
const STATUS_SUBMITTED = "new_enquiry";

export type OnboardingIntent = "save" | "continue" | "back" | "submit";

export type OnboardingDraft = {
  token: string;
  reference: string;
  step: number;
  submitted: boolean;
  answers: Answers;
  phone?: string;
  estimate?: SubmissionEstimate;
  /** Plain access code — returned once on submit only; never stored client-side permanently. */
  portalAccessCode?: string;
};

type ProjectRow = {
  id: string;
  reference: string;
  client_id: string;
  resume_token: string;
  draft_step: number;
  submitted_at: string | null;
  phone: string;
  estimated_price: number | string | null;
};

function schemaMessage(error: { message?: string } | null) {
  const message = error?.message ?? "";
  if (message) console.error("[onboarding]", message);
  if (/does not exist|schema cache|resume_token|draft_step|question_conditions|operator|client_projects|project_type|new_enquiry|portal_access_code/i.test(message)) {
    return "The project brief is not ready on the database yet. Apply the latest Supabase migrations, then try again.";
  }
  if (/project phone is required/i.test(message)) {
    return "Enter a phone number with 8 to 15 digits.";
  }
  if (/clients_name_not_blank|name_not_blank/i.test(message)) {
    return "Enter your full name (at least 2 characters).";
  }
  if (/clients_phone_digits_len|phone_digits/i.test(message)) {
    return "Enter a valid phone number with 8 to 15 digits.";
  }
  return "The brief could not be saved. Please try again.";
}

function encodeAnswer(question: OnboardingQuestion, answers: Answers) {
  const value = answers[question.key];
  if (question.type === "multi" && Array.isArray(value)) return JSON.stringify(value);
  if (question.type === "files" && isFileAnswerList(value)) return JSON.stringify(value);
  return typeof value === "string" ? value : "";
}

function decodeAnswer(question: OnboardingQuestion, raw: string): Answers[string] {
  if (question.type === "multi" || question.type === "files") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (question.type === "files" && isFileAnswerList(parsed as FileAnswer[])) return parsed as FileAnswer[];
      if (question.type === "multi" && Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string");
      }
    } catch {
      return question.type === "multi" ? [] : [];
    }
    return [];
  }
  return raw;
}

async function readAnswers(
  supabase: ReturnType<typeof createServiceClient>,
  projectId: string,
  catalog: OnboardingQuestion[],
) {
  const { data, error } = await supabase
    .from("project_answers")
    .select("value_text, questions(key)")
    .eq("project_id", projectId);
  if (error) throw new Error(schemaMessage(error));
  const answers: Answers = {};
  for (const row of data ?? []) {
    const joined = row.questions as { key?: string } | { key?: string }[] | null;
    const key = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    const question = catalog.find((item) => item.key === key) ?? onboardingQuestions.find((item) => item.key === key);
    if (!question || !key) continue;
    answers[key] = decodeAnswer(question, String(row.value_text ?? ""));
  }
  return answers;
}

async function writeAnswers(
  supabase: ReturnType<typeof createServiceClient>,
  projectId: string,
  answers: Answers,
  ids: Map<string, string>,
  catalog: OnboardingQuestion[],
) {
  const { error: deleteError } = await supabase.from("project_answers").delete().eq("project_id", projectId);
  if (deleteError) throw new Error(schemaMessage(deleteError));
  const rows = visibleQuestions(answers, catalog)
    .map((question) => {
      const questionId = ids.get(question.key);
      if (!questionId) return null;
      const value = answers[question.key];
      if (value == null) return null;
      if (question.type === "multi" && Array.isArray(value) && value.length === 0) return null;
      if (question.type === "files" && (!isFileAnswerList(value) || value.length === 0)) return null;
      if (typeof value === "string" && !value.trim()) return null;
      return { project_id: projectId, question_id: questionId, value_text: encodeAnswer(question, answers) };
    })
    .filter((row) => row !== null);
  if (!rows.length) return;
  const { error } = await supabase.from("project_answers").insert(rows);
  if (error) throw new Error(schemaMessage(error));
}

function storedFilesFor(answers: Answers, key: string): FileAnswer[] {
  const value = answers[key];
  return isFileAnswerList(value) ? value : [];
}

function textAnswer(answers: Answers, key: string) {
  const value = answers[key];
  return typeof value === "string" ? value.trim() : "";
}

export function isResumeToken(value: string) {
  return tokenPattern.test(value);
}

function estimateFromStoredPrice(price: number | string | null): SubmissionEstimate {
  if (price === null || price === undefined || price === "") {
    return { estimatedPrice: null, isCustomQuote: true, currency: "LKR", display: "Custom quote" };
  }
  const amount = Number(price);
  if (!Number.isFinite(amount)) {
    return { estimatedPrice: null, isCustomQuote: true, currency: "LKR", display: "Custom quote" };
  }
  return toSubmissionEstimate({
    currency: "LKR",
    lines: [],
    subtotal: amount,
    total: amount,
    isCustomQuote: false,
    hasEstimate: true,
  });
}

export async function loadOnboarding(token: string): Promise<OnboardingDraft | null> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    throw new Error("The brief could not be saved. Please try again.");
  }
  if (!isResumeToken(token)) return null;
  const supabase = createServiceClient();
  const catalog = await loadActiveOnboardingCatalog();
  const { data, error } = await supabase
    .from("client_projects")
    .select("id, reference, client_id, resume_token, draft_step, submitted_at, phone, estimated_price")
    .eq("resume_token", token)
    .maybeSingle();
  if (error) throw new Error(schemaMessage(error));
  if (!data) return null;
  const project = data as ProjectRow;
  const submitted = Boolean(project.submitted_at);

  // Submitted briefs must not be resumeable via token (prevents localStorage / XSS reuse).
  if (submitted) {
    return {
      token: "",
      reference: project.reference,
      step: project.draft_step,
      submitted: true,
      answers: {},
      estimate: estimateFromStoredPrice(project.estimated_price),
    };
  }

  const answers = await readAnswers(supabase, project.id, catalog);
  const pricingAnswers: Answers = {};
  for (const question of visibleQuestions(answers, catalog)) {
    const value = answers[question.key];
    if (value !== undefined) pricingAnswers[question.key] = value;
  }
  return {
    token: project.resume_token,
    reference: project.reference,
    step: project.draft_step,
    submitted: false,
    answers,
    phone: project.phone,
    estimate: toSubmissionEstimate(evaluateEstimate(await listActivePricingRules(), pricingAnswers)),
  };
}

export async function saveOnboarding(input: {
  token?: string;
  step: number;
  answers: unknown;
  intent: OnboardingIntent;
}) {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    throw new Error("The brief could not be saved. Please try again.");
  }
  const catalog = await loadActiveOnboardingCatalog();
  const stepCount = maxStep(catalog);
  const step = Math.min(stepCount, Math.max(1, Math.trunc(input.step) || 1));
  const supabase = createServiceClient();
  let existing: ProjectRow | null = null;
  if (input.token) {
    if (!isResumeToken(input.token)) throw new Error("This saved brief could not be found.");
    const { data, error } = await supabase
      .from("client_projects")
      .select("id, reference, client_id, resume_token, draft_step, submitted_at, phone, estimated_price")
      .eq("resume_token", input.token)
      .maybeSingle();
    if (error) throw new Error(schemaMessage(error));
    existing = (data as ProjectRow | null) ?? null;
    if (!existing) throw new Error("This saved brief could not be found.");
    if (existing.submitted_at) throw new Error("This brief has already been sent.");
  }

  const storedFiles = existing ? await readAnswers(supabase, existing.id, catalog) : {};
  const answers = sanitizeAnswers(input.answers, catalog);
  for (const question of catalog) {
    if (question.type !== "files") continue;
    const files = storedFiles[question.key];
    if (isFileAnswerList(files)) answers[question.key] = files;
  }

  if (input.intent !== "back") {
    const message =
      input.intent === "submit"
        ? validateBrief(answers, catalog)
        : input.intent === "continue"
          ? validateStep(step, answers, catalog)
          : validateStep(1, answers, catalog);
    if (message) throw new Error(message);
  } else if (validateStep(1, answers, catalog)) {
    if (!existing) throw new Error("Add your name, phone, and email before leaving this step.");
    const previous = Math.max(1, step - 1);
    await supabase.from("client_projects").update({ draft_step: previous }).eq("id", existing.id);
    const draft = await loadOnboarding(existing.resume_token);
    if (!draft) throw new Error("This saved brief could not be found.");
    return { ...draft, step: previous };
  }

  const name = textAnswer(answers, "full_name");
  const business = textAnswer(answers, "business_name");
  const email = textAnswer(answers, "email");
  const phone = textAnswer(answers, "phone");
  const phoneDigits = normalizeLoginPhone(phone);
  const nextStep =
    input.intent === "submit"
      ? stepCount
      : input.intent === "continue"
        ? Math.min(stepCount, step + 1)
        : input.intent === "back"
          ? Math.max(1, step - 1)
          : step;
  const submitted = input.intent === "submit";

  let clientId = existing?.client_id;
  if (clientId) {
    const { error } = await supabase.from("clients").update({ name, email, phone, business }).eq("id", clientId);
    if (error) throw new Error(schemaMessage(error));
  } else {
    const { data, error } = await supabase.from("clients").insert({ name, email, phone, business }).select("id").single();
    if (error || !data) throw new Error(schemaMessage(error));
    clientId = data.id as string;
  }

  // Price only from answers that are currently visible (conditions may hide ecommerce/booking fields, etc.)
  const pricingAnswers: Answers = {};
  for (const question of visibleQuestions(answers, catalog)) {
    const value = answers[question.key];
    if (value !== undefined) pricingAnswers[question.key] = value;
  }
  const estimate = toSubmissionEstimate(evaluateEstimate(await listActivePricingRules(), pricingAnswers));
  const projectType = textAnswer(answers, "project_type");
  // Draft fields first. Submit marks submitted_at + access code hash in one guarded update below.
  const draftPatch = {
    client_id: clientId,
    project_name: business || name,
    project_type: projectType,
    requirements: projectBriefSummary(answers, catalog),
    phone,
    email,
    status: STATUS_DRAFT,
    progress: Math.round(((nextStep - 1) / stepCount) * 100),
    current_milestone: "",
    draft_step: nextStep,
    submitted_at: null as string | null,
    estimated_price: estimate.estimatedPrice,
    phone_digits: phoneDigits,
  };

  let projectId = existing?.id;
  let reference = existing?.reference;
  let token = existing?.resume_token;
  if (!projectId) {
    token = randomBytes(32).toString("hex");
    const { data, error } = await supabase
      .from("client_projects")
      .insert({ ...draftPatch, resume_token: token })
      .select("id, reference, resume_token, phone, estimated_price")
      .single();
    if (error || !data) throw new Error(schemaMessage(error));
    projectId = data.id as string;
    reference = data.reference as string;
    token = data.resume_token as string;
  } else {
    const { data: draftRow, error } = await supabase
      .from("client_projects")
      .update(draftPatch)
      .eq("id", projectId)
      .is("submitted_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(schemaMessage(error));
    if (!draftRow) throw new Error("This brief has already been sent.");
  }

  const ids = await resolveQuestionIdsByKey(catalog.map((question) => question.key));
  await writeAnswers(supabase, projectId, answers, ids, catalog);

  let portalAccessCode: string | undefined;
  if (submitted && projectId && reference) {
    const { generatePortalAccessCode, hashPortalAccessCode } = await import("@/server/portal/access-code");
    portalAccessCode = generatePortalAccessCode();
    const submittedAt = new Date().toISOString();
    // Atomic submit: status + access code + resume invalidation in one update; race-safe.
    const { data: locked, error: lockError } = await supabase
      .from("client_projects")
      .update({
        status: STATUS_SUBMITTED,
        progress: 5,
        current_milestone: "Project Enquiry",
        draft_step: nextStep,
        submitted_at: submittedAt,
        estimated_price: estimate.estimatedPrice,
        resume_token: null,
        portal_access_code_hash: hashPortalAccessCode(portalAccessCode),
      })
      .eq("id", projectId)
      .is("submitted_at", null)
      .select("id")
      .maybeSingle();
    if (lockError) throw new Error(schemaMessage(lockError));
    if (!locked) throw new Error("This brief has already been sent.");
    token = "";

    const { applyProjectWorkflow } = await import("@/server/projects/workflow");
    await applyProjectWorkflow({
      projectId,
      status: "new_enquiry",
      progress: 5,
      useServiceRole: true,
    });
    await logProjectActivity({
      projectId,
      actor: "client",
      action: "project.submitted",
      summary: `Project brief submitted as ${reference}`,
      meta: { reference, projectType, estimatedPrice: estimate.estimatedPrice },
      useServiceRole: true,
    });
    const { notifyProjectSubmitted, sendProjectSubmittedEmail } = await import("@/server/notifications/events");
    const { notifyProjectBriefTelegram } = await import("@/server/cms/telegram");
    const projectName = business || name;
    const emailStatus = await sendProjectSubmittedEmail({
      clientName: name,
      clientEmail: email,
      reference: reference!,
      phone,
      accessCode: portalAccessCode!,
      projectName,
      estimate: estimate.display,
      projectId,
    });
    await Promise.all([
      notifyProjectSubmitted({
        projectId,
        reference,
        projectName,
      }),
      notifyProjectBriefTelegram({
        reference: reference!,
        name,
        email,
        phone,
        projectName,
        projectType: projectType || "—",
        estimate: estimate.display,
        emailStatus,
      }),
    ]);
  }

  const fresh = submitted ? {} : await readAnswers(supabase, projectId, catalog);
  const draft: OnboardingDraft = {
    token: token ?? "",
    reference: reference!,
    step: nextStep,
    submitted,
    answers: fresh,
    phone,
    estimate,
    portalAccessCode,
  };
  return draft;
}

export async function addOnboardingFile(input: { token: string; field: string; file: File }) {
  const loaded = await loadOnboarding(input.token);
  if (!loaded || loaded.submitted) throw new Error("This saved brief could not be found.");
  const catalog = await loadActiveOnboardingCatalog();
  const question = catalog.find((item) => item.key === input.field && item.type === "files");
  if (!question || !isShown(question, loaded.answers)) throw new Error("This upload is not part of the current brief.");
  const current = storedFilesFor(loaded.answers, question.key);
  if (current.length >= FILE_LIMIT) throw new Error("You can upload up to 6 files for this question.");

  const supabase = createServiceClient();
  const { data: project, error: findError } = await supabase
    .from("client_projects")
    .select("id")
    .eq("resume_token", input.token)
    .maybeSingle();
  if (findError || !project) throw new Error(schemaMessage(findError));

  const extension = input.file.type === "image/jpeg" ? "jpg" : input.file.type === "application/pdf" ? "pdf" : input.file.type.split("/")[1] || "bin";
  const path = `${project.id}/${question.key}/${newId("file")}.${extension}`;
  const buffer = Buffer.from(await input.file.arrayBuffer());
  const { error: uploadError } = await supabase.storage.from("project-files").upload(path, buffer, {
    contentType: input.file.type,
    upsert: false,
  });
  if (uploadError) throw new Error("The file could not be uploaded. Please try again.");

  const files: FileAnswer[] = [...current, { path, name: input.file.name.slice(0, 180) }];
  const ids = await resolveQuestionIdsByKey([question.key]);
  const questionId = ids.get(question.key);
  if (!questionId) throw new Error("The brief could not be saved. Please try again.");
  const { error } = await supabase.from("project_answers").upsert(
    { project_id: project.id, question_id: questionId, value_text: JSON.stringify(files) },
    { onConflict: "project_id,question_id" },
  );
  if (error) throw new Error(schemaMessage(error));
  await supabase.from("project_files").insert({
    project_id: project.id,
    name: input.file.name.slice(0, 180),
    category: "reference",
    storage_path: path,
    mime_type: input.file.type,
    size_bytes: input.file.size,
    uploaded_by: "client",
    visibility: "client",
  });
  return { files };
}

export async function removeOnboardingFile(input: { token: string; field: string; path: string }) {
  const loaded = await loadOnboarding(input.token);
  if (!loaded || loaded.submitted) throw new Error("This saved brief could not be found.");
  const catalog = await loadActiveOnboardingCatalog();
  const question = catalog.find((item) => item.key === input.field && item.type === "files");
  if (!question) throw new Error("This file is not part of the brief.");
  const current = storedFilesFor(loaded.answers, question.key);
  if (!current.some((file) => file.path === input.path)) throw new Error("This file is not part of the brief.");
  const supabase = createServiceClient();
  const { data: project } = await supabase.from("client_projects").select("id").eq("resume_token", input.token).maybeSingle();
  if (!project || !input.path.startsWith(`${project.id}/`)) throw new Error("This file is not part of the brief.");
  await supabase.storage.from("project-files").remove([input.path]);
  await supabase.from("project_files").delete().eq("storage_path", input.path);
  const files = current.filter((file) => file.path !== input.path);
  const ids = await resolveQuestionIdsByKey([question.key]);
  const questionId = ids.get(question.key);
  if (!questionId) throw new Error("The brief could not be saved. Please try again.");
  await supabase.from("project_answers").upsert(
    { project_id: project.id, question_id: questionId, value_text: JSON.stringify(files) },
    { onConflict: "project_id,question_id" },
  );
  return { files };
}

export function questionsOnStep(step: number, answers: Answers, catalog?: OnboardingQuestion[]) {
  return questionsForStep(step, answers, catalog);
}
