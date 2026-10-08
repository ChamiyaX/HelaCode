import type { AdminClientListItem } from "@/lib/clients/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type { AdminClientListItem };

type ClientRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  business: string | null;
  created_at: string;
  client_projects:
    | { id: string; reference: string; project_name: string; created_at: string; status: string }[]
    | null;
};

export async function listAdminClients(): Promise<AdminClientListItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("clients")
    .select(
      `
      id, name, email, phone, business, created_at,
      client_projects ( id, reference, project_name, created_at, status )
    `,
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  return ((data as unknown as ClientRow[] | null) ?? []).map((row) => {
    const projects = [...(row.client_projects ?? [])]
      .filter((project) => project.status !== "onboarding")
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const latest = projects[0] ?? null;
    return {
      id: row.id,
      name: row.name || "—",
      email: row.email ?? "",
      phone: row.phone ?? "",
      business: row.business ?? "",
      projectCount: projects.length,
      latestProjectId: latest?.id ?? null,
      latestProjectReference: latest?.reference ?? null,
      latestProjectName: latest?.project_name ?? null,
      createdAt: row.created_at,
    };
  });
}
