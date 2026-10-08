import type { ChannelState, NotificationAudience, NotificationRecord } from "@/lib/notifications/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

type NotificationRow = {
  id: string;
  audience: string;
  kind: string;
  project_id: string | null;
  client_id: string | null;
  title: string;
  body: string;
  href: string;
  meta: Record<string, unknown> | null;
  channel_state: ChannelState | null;
  read_at: string | null;
  created_at: string;
  client_projects?:
    | { reference?: string; project_name?: string }
    | { reference?: string; project_name?: string }[]
    | null;
};

function mapRow(row: NotificationRow): NotificationRecord {
  const project = Array.isArray(row.client_projects) ? row.client_projects[0] : row.client_projects;
  return {
    id: row.id,
    audience: row.audience as NotificationAudience,
    kind: row.kind,
    projectId: row.project_id,
    clientId: row.client_id,
    title: row.title,
    body: row.body ?? "",
    href: row.href ?? "",
    meta: row.meta ?? {},
    channelState: row.channel_state ?? { in_app: "delivered" },
    readAt: row.read_at,
    createdAt: row.created_at,
    projectReference: project?.reference,
    projectName: project?.project_name,
  };
}

const selectList = `
  id, audience, kind, project_id, client_id, title, body, href, meta, channel_state, read_at, created_at,
  client_projects ( reference, project_name )
`;

export async function listAdminNotifications(limit = 50): Promise<NotificationRecord[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(selectList)
    .eq("audience", "admin")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data as unknown as NotificationRow[] | null) ?? []).map(mapRow);
}

export async function countAdminUnread(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("audience", "admin")
    .is("read_at", null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function markAdminNotificationRead(id: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("audience", "admin")
    .is("read_at", null);
  if (error) throw new Error(error.message);
}

export async function markAllAdminNotificationsRead(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("audience", "admin")
    .is("read_at", null)
    .select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function listPortalNotifications(projectId: string, limit = 50): Promise<NotificationRecord[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(selectList)
    .eq("audience", "client")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data as unknown as NotificationRow[] | null) ?? []).map((row) => {
    const mapped = mapRow(row);
    return {
      ...mapped,
      clientId: null,
      channelState: { in_app: "delivered" },
      meta: {},
    };
  });
}

export async function countPortalUnread(projectId: string): Promise<number> {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("audience", "client")
    .eq("project_id", projectId)
    .is("read_at", null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function markPortalNotificationRead(projectId: string, id: string): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("audience", "client")
    .eq("project_id", projectId)
    .is("read_at", null);
  if (error) throw new Error(error.message);
}

export async function markAllPortalNotificationsRead(projectId: string): Promise<number> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("audience", "client")
    .eq("project_id", projectId)
    .is("read_at", null)
    .select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}
