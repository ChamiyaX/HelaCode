function cleanEnv(value: string | undefined) {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

function cleanUrl(value: string | undefined) {
  return cleanEnv(value)
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "")
    .replace(/\/auth\/v1$/i, "");
}

export function isSupabaseConfigured() {
  return Boolean(cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) && cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
}

export function getSupabaseUrl() {
  const url = cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return url;
}

export function getSupabaseAnonKey() {
  const key = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not set.");
  return key;
}

export function getSupabaseServiceRoleKey() {
  const key = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  return key;
}

export function isServiceRoleConfigured() {
  return Boolean(cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY));
}
