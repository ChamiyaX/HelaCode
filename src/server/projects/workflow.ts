import { portalJourneyStages } from "@/lib/portal/journey";
import type { PaymentStatus, PaymentType } from "@/lib/payments/types";
import {
  isManagedProjectStatus,
  milestoneTitleForStatus,
  suggestedProgressForStatus,
  type ManagedProjectStatus,
} from "@/lib/projects/statuses";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

type DbClient = ReturnType<typeof createServiceClient> | Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type WorkflowPatch = {
  projectId: string;
  status: ManagedProjectStatus;
  /** When omitted, uses suggestedProgressForStatus(status). */
  progress?: number;
  /** When omitted, uses milestoneTitleForStatus(status). */
  currentMilestone?: string;
  /** Only apply if the project is currently one of these statuses. */
  onlyIfStatusIn?: string[];
  useServiceRole?: boolean;
};

function client(useServiceRole?: boolean): Promise<DbClient> | DbClient {
  return useServiceRole ? createServiceClient() : createSupabaseServerClient();
}

/** Rebuild project_milestones rows for the canonical journey. */
export async function syncProjectMilestones(
  projectId: string,
  status: string,
  progress: number,
  currentMilestone: string,
  options?: { useServiceRole?: boolean },
) {
  const supabase = await client(options?.useServiceRole);
  const titles = portalJourneyStages.map((stage) => stage.title);

  let currentIndex = titles.findIndex((title) => title.toLowerCase() === currentMilestone.trim().toLowerCase());
  if (currentIndex < 0 && isManagedProjectStatus(status)) {
    const suggested = milestoneTitleForStatus(status);
    currentIndex = titles.findIndex((title) => title.toLowerCase() === suggested.toLowerCase());
  }
  if (currentIndex < 0) {
    currentIndex = Math.max(0, Math.min(titles.length - 1, Math.floor((progress / 100) * titles.length)));
  }
  if (isManagedProjectStatus(status) && status === "completed") {
    currentIndex = titles.length;
  }

  const allDone = currentIndex >= titles.length;
  const rows = titles.map((title, index) => ({
    project_id: projectId,
    title,
    description: "",
    status: allDone || index < currentIndex ? "done" : index === currentIndex ? "in_progress" : "pending",
    sort_order: (index + 1) * 10,
  }));

  await supabase.from("project_milestones").delete().eq("project_id", projectId);
  await supabase.from("project_milestones").insert(rows);

  return allDone ? titles[titles.length - 1] ?? "Project Completed" : titles[currentIndex] ?? "";
}

/**
 * Apply a workflow status to a project and keep progress + milestones aligned.
 * Does not touch payment rows — payments stay manually recorded by admin.
 */
export async function applyProjectWorkflow(input: WorkflowPatch): Promise<{
  status: ManagedProjectStatus;
  progress: number;
  currentMilestone: string;
  applied: boolean;
}> {
  const supabase = await client(input.useServiceRole);
  const progress =
    typeof input.progress === "number"
      ? Math.round(Math.max(0, Math.min(100, input.progress)))
      : suggestedProgressForStatus(input.status);
  const currentMilestone = (input.currentMilestone?.trim() || milestoneTitleForStatus(input.status)).trim();

  let query = supabase
    .from("client_projects")
    .update({
      status: input.status,
      progress,
      current_milestone: currentMilestone,
    })
    .eq("id", input.projectId);

  if (input.onlyIfStatusIn?.length) {
    query = query.in("status", input.onlyIfStatusIn);
  }

  const { data, error } = await query.select("id").maybeSingle();
  if (error) throw new Error(error.message);

  if (!data) {
    return { status: input.status, progress, currentMilestone, applied: false };
  }

  const synced = await syncProjectMilestones(input.projectId, input.status, progress, currentMilestone, {
    useServiceRole: input.useServiceRole,
  });

  if (synced && synced !== currentMilestone) {
    await supabase.from("client_projects").update({ current_milestone: synced }).eq("id", input.projectId);
  }

  return {
    status: input.status,
    progress,
    currentMilestone: synced || currentMilestone,
    applied: true,
  };
}

const ADVANCE_FROM: ManagedProjectStatus[] = [
  "quotation_sent",
  "quotation_accepted",
  "advance_payment_pending",
];

const FINAL_FROM: ManagedProjectStatus[] = [
  "client_review",
  "revisions",
  "final_approval",
  "final_payment_pending",
];

/**
 * After admin records a payment, advance the project when that payment is confirmed paid/partial.
 * Never marks the payment itself — only reacts to an admin-chosen payment status.
 */
export async function syncProjectAfterPayment(input: {
  projectId: string;
  paymentType: PaymentType;
  paymentStatus: PaymentStatus;
  useServiceRole?: boolean;
}): Promise<ManagedProjectStatus | null> {
  if (input.paymentStatus !== "paid" && input.paymentStatus !== "partial") {
    return null;
  }

  const supabase = await client(input.useServiceRole);
  const { data: project, error } = await supabase
    .from("client_projects")
    .select("status")
    .eq("id", input.projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!project || !isManagedProjectStatus(String(project.status))) return null;

  const current = project.status as ManagedProjectStatus;

  if (input.paymentType === "advance" && ADVANCE_FROM.includes(current)) {
    await applyProjectWorkflow({
      projectId: input.projectId,
      status: "requirements_review",
      useServiceRole: input.useServiceRole,
    });
    return "requirements_review";
  }

  if (input.paymentType === "final" && FINAL_FROM.includes(current)) {
    await applyProjectWorkflow({
      projectId: input.projectId,
      status: "ready_for_launch",
      useServiceRole: input.useServiceRole,
    });
    return "ready_for_launch";
  }

  return null;
}
