import { createServiceClient } from "@/lib/supabase/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ActivityActor = "admin" | "client" | "system";

export type LogProjectActivityInput = {
  projectId: string;
  actor: ActivityActor;
  action: string;
  summary: string;
  meta?: Record<string, unknown>;
  /** Prefer service role for portal/onboarding paths that bypass RLS. */
  useServiceRole?: boolean;
};

/** Append one internal activity row. Failures are logged; they never block the main action. */
export async function logProjectActivity(input: LogProjectActivityInput) {
  const action = input.action.trim();
  const summary = input.summary.trim();
  if (!action || !summary) return;

  try {
    const supabase = input.useServiceRole ? createServiceClient() : await createSupabaseServerClient();
    const { error } = await supabase.from("project_activity").insert({
      project_id: input.projectId,
      actor: input.actor,
      action,
      summary,
      meta: input.meta ?? {},
    });
    if (error) console.error("[project_activity]", error.message);
  } catch (error) {
    console.error("[project_activity]", error instanceof Error ? error.message : error);
  }
}
