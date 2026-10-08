import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generatePortalAccessCode, hashPortalAccessCode } from "@/server/portal/access-code";
import { logProjectActivity } from "@/server/projects/activity";

/** Admin: replace portal access code. Invalidates any previous code. */
export async function reissuePortalAccessCode(projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: project, error } = await supabase
    .from("client_projects")
    .select("id, reference, submitted_at, status")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!project) throw new Error("Project not found.");
  if (!project.submitted_at || project.status === "onboarding") {
    throw new Error("Access codes are only for submitted projects.");
  }

  const accessCode = generatePortalAccessCode();
  const { error: updateError } = await supabase
    .from("client_projects")
    .update({ portal_access_code_hash: hashPortalAccessCode(accessCode) })
    .eq("id", projectId);
  if (updateError) throw new Error(updateError.message);

  await logProjectActivity({
    projectId,
    actor: "admin",
    action: "portal.access_code_reissued",
    summary: `Portal access code reissued for ${project.reference}`,
    meta: {},
  });

  return {
    reference: project.reference as string,
    accessCode,
  };
}
