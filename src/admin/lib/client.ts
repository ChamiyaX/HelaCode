export class AdminApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function adminJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "same-origin",
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new AdminApiError(response.status, data.error || "Request failed");
  }
  return data;
}

export async function adminUpload(file: File, folder = "site", replaceUrl?: string) {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  if (replaceUrl) body.append("replaceUrl", replaceUrl);
  return adminJson<{ url: string; path: string }>("/api/admin/upload", { method: "POST", body });
}
