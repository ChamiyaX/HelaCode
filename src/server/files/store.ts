import { newId } from "@/lib/id";
import {
  ALLOWED_PROJECT_MIME,
  MAX_PROJECT_FILE_BYTES,
  extensionForMime,
  fileCategoryLabels,
  formatFileSize,
  isAdminFileCategory,
  isClientFileCategory,
  isFileCategory,
  sanitizeFileName,
  type FileCategory,
  type FileVisibility,
  type ProjectFileOption,
  type ProjectFileRecord,
} from "@/lib/files/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { logProjectActivity } from "@/server/projects/activity";

const BUCKET = "project-files";

type FileRow = {
  id: string;
  project_id: string;
  name: string;
  category?: string | null;
  mime_type: string | null;
  size_bytes: number | string | null;
  uploaded_by: string;
  visibility: string;
  storage_path: string;
  created_at: string;
  client_projects?: {
    reference?: string;
    project_name?: string;
    clients?: { name?: string; business?: string } | { name?: string; business?: string }[] | null;
  } | null;
};

function firstClient(
  value: { name?: string; business?: string } | { name?: string; business?: string }[] | null | undefined,
) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function mapFile(row: FileRow, options: { includeProject?: boolean } = {}): ProjectFileRecord {
  const category = isFileCategory(String(row.category ?? "documents"))
    ? (row.category as FileCategory)
    : "documents";
  const project = row.client_projects;
  const client = firstClient(project?.clients);
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    category,
    categoryLabel: fileCategoryLabels[category],
    mimeType: row.mime_type || "",
    sizeBytes: Number(row.size_bytes ?? 0),
    sizeLabel: formatFileSize(Number(row.size_bytes ?? 0)),
    uploadedBy: row.uploaded_by === "client" ? "client" : "admin",
    visibility: row.visibility === "admin" ? "admin" : "client",
    createdAt: row.created_at,
    ...(options.includeProject
      ? {
          projectReference: project?.reference,
          projectName: project?.project_name || client?.business || client?.name,
        }
      : {}),
  };
}

function validateUpload(file: File, category: string, role: "admin" | "client") {
  if (!(file instanceof File) || file.size <= 0) throw new Error("Choose a file to upload.");
  if (file.size > MAX_PROJECT_FILE_BYTES) throw new Error("Files must be 12MB or smaller.");
  if (!ALLOWED_PROJECT_MIME.has(file.type)) {
    throw new Error("That file type is not allowed. Use images, PDF, Office docs, text, CSV, or ZIP.");
  }
  if (role === "client" && !isClientFileCategory(category)) {
    throw new Error("Choose a valid file category.");
  }
  if (role === "admin" && !isAdminFileCategory(category)) {
    throw new Error("Choose a valid file category.");
  }
}

function contentDisposition(fileName: string) {
  const safe = sanitizeFileName(fileName).replace(/"/g, "");
  const ascii = safe.replace(/[^\x20-\x7E]/g, "_") || "file";
  const encoded = encodeURIComponent(safe);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export async function listProjectsForFiles(): Promise<ProjectFileOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select("id, reference, project_name, clients ( name, business )")
    .neq("status", "onboarding")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const client = firstClient(row.clients as { name?: string; business?: string } | { name?: string; business?: string }[]);
    return {
      id: row.id as string,
      reference: row.reference as string,
      projectName: row.project_name as string,
      clientName: client?.name || client?.business || "—",
    };
  });
}

export async function listAdminProjectFiles(projectId?: string): Promise<ProjectFileRecord[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("project_files")
    .select(
      `
      id, project_id, name, category, mime_type, size_bytes, uploaded_by, visibility, storage_path, created_at,
      client_projects ( reference, project_name, clients ( name, business ) )
    `,
    )
    .order("created_at", { ascending: false });
  if (projectId) query = query.eq("project_id", projectId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data as unknown as FileRow[] | null) ?? []).map((row) => mapFile(row, { includeProject: true }));
}

export async function listPortalProjectFiles(projectId: string): Promise<ProjectFileRecord[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("project_files")
    .select("id, project_id, name, category, mime_type, size_bytes, uploaded_by, visibility, storage_path, created_at")
    .eq("project_id", projectId)
    .eq("visibility", "client")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as unknown as FileRow[] | null) ?? []).map((row) => mapFile(row));
}

export async function uploadAdminProjectFile(input: {
  projectId: string;
  category: string;
  visibility: FileVisibility;
  file: File;
}): Promise<ProjectFileRecord> {
  validateUpload(input.file, input.category, "admin");
  if (input.visibility !== "client" && input.visibility !== "admin") {
    throw new Error("Invalid visibility.");
  }

  const supabaseAdmin = await createSupabaseServerClient();
  const { data: project, error: projectError } = await supabaseAdmin
    .from("client_projects")
    .select("id")
    .eq("id", input.projectId)
    .maybeSingle();
  if (projectError || !project) throw new Error("Project not found.");

  const category = input.category as FileCategory;
  const name = sanitizeFileName(input.file.name);
  const ext = extensionForMime(input.file.type, name);
  const path = `${input.projectId}/admin/${category}/${newId("file")}.${ext}`;
  const service = createServiceClient();
  const buffer = Buffer.from(await input.file.arrayBuffer());

  const { error: uploadError } = await service.storage.from(BUCKET).upload(path, buffer, {
    contentType: input.file.type,
    upsert: false,
  });
  if (uploadError) throw new Error(uploadError.message || "Upload failed.");

  const { data, error } = await supabaseAdmin
    .from("project_files")
    .insert({
      project_id: input.projectId,
      name,
      category,
      storage_path: path,
      mime_type: input.file.type,
      size_bytes: input.file.size,
      uploaded_by: "admin",
      visibility: input.visibility,
    })
    .select(
      `
      id, project_id, name, category, mime_type, size_bytes, uploaded_by, visibility, storage_path, created_at,
      client_projects ( reference, project_name, clients ( name, business ) )
    `,
    )
    .single();
  if (error || !data) {
    await service.storage.from(BUCKET).remove([path]);
    throw new Error(error?.message ?? "Could not save file record.");
  }

  const record = mapFile(data as unknown as FileRow, { includeProject: true });
  await logProjectActivity({
    projectId: input.projectId,
    actor: "admin",
    action: "file.uploaded",
    summary: `Uploaded ${fileCategoryLabels[category].toLowerCase()}: ${name}`,
    meta: { fileId: record.id, category, visibility: input.visibility },
  });
  if (input.visibility === "client") {
    const { notifyFileUploaded } = await import("@/server/notifications/events");
    notifyFileUploaded({ projectId: input.projectId, by: "admin", fileName: name });
  }
  return record;
}

export async function uploadPortalProjectFile(input: {
  projectId: string;
  category: string;
  file: File;
}): Promise<ProjectFileRecord> {
  validateUpload(input.file, input.category, "client");

  const service = createServiceClient();
  const { data: project, error: projectError } = await service
    .from("client_projects")
    .select("id")
    .eq("id", input.projectId)
    .maybeSingle();
  if (projectError || !project) throw new Error("Project not found.");

  const category = input.category as FileCategory;
  const name = sanitizeFileName(input.file.name);
  const ext = extensionForMime(input.file.type, name);
  const path = `${input.projectId}/client/${category}/${newId("file")}.${ext}`;
  const buffer = Buffer.from(await input.file.arrayBuffer());

  const { error: uploadError } = await service.storage.from(BUCKET).upload(path, buffer, {
    contentType: input.file.type,
    upsert: false,
  });
  if (uploadError) throw new Error("The file could not be uploaded. Please try again.");

  const { data, error } = await service
    .from("project_files")
    .insert({
      project_id: input.projectId,
      name,
      category,
      storage_path: path,
      mime_type: input.file.type,
      size_bytes: input.file.size,
      uploaded_by: "client",
      visibility: "client",
    })
    .select("id, project_id, name, category, mime_type, size_bytes, uploaded_by, visibility, storage_path, created_at")
    .single();
  if (error || !data) {
    await service.storage.from(BUCKET).remove([path]);
    throw new Error("The file could not be saved. Please try again.");
  }

  const record = mapFile(data as unknown as FileRow);
  await logProjectActivity({
    projectId: input.projectId,
    actor: "client",
    action: "file.uploaded",
    summary: `Client uploaded ${fileCategoryLabels[category].toLowerCase()}: ${name}`,
    meta: { fileId: record.id, category },
    useServiceRole: true,
  });
  const { notifyFileUploaded } = await import("@/server/notifications/events");
  notifyFileUploaded({ projectId: input.projectId, by: "client", fileName: name });
  return record;
}

async function loadFileRow(id: string, options: { projectId?: string; visibility?: FileVisibility } = {}) {
  const service = createServiceClient();
  let query = service
    .from("project_files")
    .select("id, project_id, name, category, mime_type, size_bytes, uploaded_by, visibility, storage_path, created_at")
    .eq("id", id);
  if (options.projectId) query = query.eq("project_id", options.projectId);
  if (options.visibility) query = query.eq("visibility", options.visibility);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return (data as FileRow | null) ?? null;
}

export async function downloadProjectFile(input: {
  fileId: string;
  projectId?: string;
  /** Portal downloads must only read client-visible files for the session project. */
  portalOnly?: boolean;
}): Promise<{ body: Blob; fileName: string; mimeType: string }> {
  const row = await loadFileRow(input.fileId, {
    projectId: input.projectId,
    visibility: input.portalOnly ? "client" : undefined,
  });
  if (!row) throw new Error("File not found.");
  if (input.portalOnly && row.visibility !== "client") throw new Error("File not found.");
  if (input.projectId && row.project_id !== input.projectId) throw new Error("File not found.");

  const service = createServiceClient();
  const { data, error } = await service.storage.from(BUCKET).download(row.storage_path);
  if (error || !data) throw new Error("Could not download this file.");

  return {
    body: data,
    fileName: row.name,
    mimeType: row.mime_type || "application/octet-stream",
  };
}

export function downloadResponse(payload: { body: Blob; fileName: string; mimeType: string }) {
  return new Response(payload.body, {
    headers: {
      "Content-Type": payload.mimeType,
      "Content-Disposition": contentDisposition(payload.fileName),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function deleteAdminProjectFile(fileId: string): Promise<void> {
  const row = await loadFileRow(fileId);
  if (!row) throw new Error("File not found.");
  const service = createServiceClient();
  await service.storage.from(BUCKET).remove([row.storage_path]);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("project_files").delete().eq("id", fileId);
  if (error) throw new Error(error.message);
  await logProjectActivity({
    projectId: row.project_id,
    actor: "admin",
    action: "file.deleted",
    summary: `Deleted file: ${row.name}`,
    meta: { fileId, storagePath: row.storage_path },
  });
}

export async function deletePortalProjectFile(fileId: string, projectId: string): Promise<void> {
  const row = await loadFileRow(fileId, { projectId, visibility: "client" });
  if (!row) throw new Error("File not found.");
  if (row.uploaded_by !== "client") throw new Error("You can only remove files you uploaded.");

  const service = createServiceClient();
  await service.storage.from(BUCKET).remove([row.storage_path]);
  const { error } = await service.from("project_files").delete().eq("id", fileId).eq("project_id", projectId);
  if (error) throw new Error(error.message);

  await logProjectActivity({
    projectId,
    actor: "client",
    action: "file.deleted",
    summary: `Client removed file: ${row.name}`,
    meta: { fileId },
    useServiceRole: true,
  });
}
