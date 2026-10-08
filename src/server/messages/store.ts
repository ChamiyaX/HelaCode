import { formatFileSize } from "@/lib/files/types";
import {
  isClientMessageKind,
  isMessageKind,
  messageKindLabels,
  previewMessage,
  type MessageConversation,
  type MessageKind,
  type MessageSenderType,
  type ProjectMessage,
} from "@/lib/messages/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { uploadAdminProjectFile, uploadPortalProjectFile } from "@/server/files/store";
import { logProjectActivity } from "@/server/projects/activity";

type MessageRow = {
  id: string;
  project_id: string;
  author_role: string;
  sender_name?: string | null;
  kind?: string | null;
  body: string;
  attachment_file_id?: string | null;
  read_at?: string | null;
  created_at: string;
  project_files?: {
    id?: string;
    name?: string;
    mime_type?: string | null;
    size_bytes?: number | string | null;
  } | null;
};

function mapMessage(row: MessageRow, viewer: "admin" | "client"): ProjectMessage {
  const kind = isMessageKind(String(row.kind ?? "general")) ? (row.kind as MessageKind) : "general";
  const senderType: MessageSenderType = row.author_role === "admin" ? "ADMIN" : "CLIENT";
  const defaultName = senderType === "ADMIN" ? "HelaCode" : "Client";
  const attachment = row.project_files?.id
    ? {
        id: row.project_files.id,
        name: row.project_files.name || "Attachment",
        mimeType: row.project_files.mime_type || "",
        sizeLabel: formatFileSize(Number(row.project_files.size_bytes ?? 0)),
      }
    : null;

  const unreadForViewer =
    viewer === "admin"
      ? row.author_role === "client" && !row.read_at
      : row.author_role === "admin" && !row.read_at;

  return {
    id: row.id,
    projectId: row.project_id,
    senderName: (row.sender_name || "").trim() || defaultName,
    senderType,
    kind,
    kindLabel: messageKindLabels[kind],
    body: row.body,
    attachment,
    createdAt: row.created_at,
    readAt: row.read_at ?? null,
    unread: Boolean(unreadForViewer),
  };
}

const messageSelect = `
  id, project_id, author_role, sender_name, kind, body, attachment_file_id, read_at, created_at,
  project_files ( id, name, mime_type, size_bytes )
`;

async function getClientDisplayName(projectId: string, useServiceRole: boolean) {
  const supabase = useServiceRole ? createServiceClient() : await createSupabaseServerClient();
  const { data } = await supabase
    .from("client_projects")
    .select("project_name, clients ( name, business )")
    .eq("id", projectId)
    .maybeSingle();
  if (!data) return "Client";
  const joined = data.clients as { name?: string; business?: string } | { name?: string; business?: string }[] | null;
  const client = Array.isArray(joined) ? joined[0] : joined;
  return (client?.name || client?.business || data.project_name || "Client").trim() || "Client";
}

export async function listPortalMessages(projectId: string): Promise<ProjectMessage[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("messages")
    .select(messageSelect)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return ((data as unknown as MessageRow[] | null) ?? []).map((row) => mapMessage(row, "client"));
}

export async function markPortalMessagesRead(projectId: string) {
  const supabase = createServiceClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .eq("author_role", "admin")
    .is("read_at", null);
}

export async function sendPortalMessage(input: {
  projectId: string;
  kind: string;
  body: string;
  file?: File | null;
}): Promise<ProjectMessage> {
  const body = input.body.trim();
  if (body.length < 2) throw new Error("Type a message before sending.");
  if (body.length > 8000) throw new Error("Keep messages under 8000 characters.");
  if (!isClientMessageKind(input.kind)) throw new Error("Choose a message type.");

  let attachmentFileId: string | null = null;
  if (input.file && input.file.size > 0) {
    const uploaded = await uploadPortalProjectFile({
      projectId: input.projectId,
      category: "documents",
      file: input.file,
    });
    attachmentFileId = uploaded.id;
  }

  const senderName = await getClientDisplayName(input.projectId, true);
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      project_id: input.projectId,
      author_role: "client",
      sender_name: senderName,
      kind: input.kind,
      body,
      attachment_file_id: attachmentFileId,
      read_at: null,
    })
    .select(messageSelect)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not send message.");

  await logProjectActivity({
    projectId: input.projectId,
    actor: "client",
    action: "message.sent",
    summary: `Client sent a ${messageKindLabels[input.kind as MessageKind].toLowerCase()}`,
    meta: { messageId: data.id, kind: input.kind },
    useServiceRole: true,
  });
  const { notifyNewMessage } = await import("@/server/notifications/events");
  notifyNewMessage({
    projectId: input.projectId,
    from: "client",
    preview: body.slice(0, 140),
  });

  return mapMessage(data as unknown as MessageRow, "client");
}

export async function listAdminConversations(): Promise<MessageConversation[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select(
      `
      id, reference, project_name,
      clients ( name, business ),
      messages ( id, author_role, body, created_at, read_at )
    `,
    )
    .neq("status", "onboarding")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);

  const conversations: MessageConversation[] = [];
  for (const row of data ?? []) {
    const messages = [...((row.messages as {
      id?: string;
      author_role?: string;
      body?: string;
      created_at?: string;
      read_at?: string | null;
    }[] | null) ?? [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    if (!messages.length) continue;

    const last = messages[messages.length - 1]!;
    const clientJoin = row.clients as { name?: string; business?: string } | { name?: string; business?: string }[] | null;
    const client = Array.isArray(clientJoin) ? clientJoin[0] : clientJoin;
    const unreadCount = messages.filter((item) => item.author_role === "client" && !item.read_at).length;

    conversations.push({
      projectId: row.id as string,
      projectReference: row.reference as string,
      projectName: row.project_name as string,
      clientName: client?.name || client?.business || "—",
      lastMessage: previewMessage(String(last.body ?? "")),
      lastMessageAt: String(last.created_at ?? ""),
      lastSenderType: last.author_role === "admin" ? "ADMIN" : "CLIENT",
      unreadCount,
    });
  }

  conversations.sort((a, b) => {
    if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
    return b.lastMessageAt.localeCompare(a.lastMessageAt);
  });

  return conversations;
}

export async function getAdminConversation(projectId: string): Promise<{
  projectId: string;
  projectReference: string;
  projectName: string;
  clientName: string;
  messages: ProjectMessage[];
} | null> {
  const supabase = await createSupabaseServerClient();
  const { data: project, error } = await supabase
    .from("client_projects")
    .select("id, reference, project_name, clients ( name, business )")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!project) return null;

  const { data: rows, error: msgError } = await supabase
    .from("messages")
    .select(messageSelect)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (msgError) throw new Error(msgError.message);

  const clientJoin = project.clients as { name?: string; business?: string } | { name?: string; business?: string }[] | null;
  const client = Array.isArray(clientJoin) ? clientJoin[0] : clientJoin;

  return {
    projectId: project.id as string,
    projectReference: project.reference as string,
    projectName: project.project_name as string,
    clientName: client?.name || client?.business || "—",
    messages: ((rows as unknown as MessageRow[] | null) ?? []).map((row) => mapMessage(row, "admin")),
  };
}

export async function markAdminMessagesRead(projectId: string) {
  const supabase = await createSupabaseServerClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .eq("author_role", "client")
    .is("read_at", null);
}

export async function sendAdminMessage(input: {
  projectId: string;
  body: string;
  senderName?: string;
  file?: File | null;
}): Promise<ProjectMessage> {
  const body = input.body.trim();
  if (body.length < 2) throw new Error("Type a reply before sending.");
  if (body.length > 8000) throw new Error("Keep messages under 8000 characters.");

  const supabase = await createSupabaseServerClient();
  const { data: project, error: projectError } = await supabase
    .from("client_projects")
    .select("id")
    .eq("id", input.projectId)
    .maybeSingle();
  if (projectError || !project) throw new Error("Project not found.");

  let attachmentFileId: string | null = null;
  if (input.file && input.file.size > 0) {
    const uploaded = await uploadAdminProjectFile({
      projectId: input.projectId,
      category: "documents",
      visibility: "client",
      file: input.file,
    });
    attachmentFileId = uploaded.id;
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      project_id: input.projectId,
      author_role: "admin",
      sender_name: (input.senderName || "HelaCode").trim() || "HelaCode",
      kind: "reply",
      body,
      attachment_file_id: attachmentFileId,
      read_at: null,
    })
    .select(messageSelect)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not send reply.");

  await logProjectActivity({
    projectId: input.projectId,
    actor: "admin",
    action: "message.sent",
    summary: "Admin replied in project conversation",
    meta: { messageId: data.id },
  });
  const { notifyNewMessage } = await import("@/server/notifications/events");
  notifyNewMessage({
    projectId: input.projectId,
    from: "admin",
    preview: body.slice(0, 140),
  });

  return mapMessage(data as unknown as MessageRow, "admin");
}

export async function adminUnreadMessageCount(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("author_role", "client")
    .is("read_at", null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}
