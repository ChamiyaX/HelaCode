import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { newId } from "@/lib/id";
import { storagePathFromPublicUrl } from "@/lib/supabase/media";

const MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const FOLDERS = new Set(["profile", "projects", "demos", "site"]);

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  const form = await request.formData();
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "site");
  const replaceUrl = String(form.get("replaceUrl") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Use JPEG, PNG, WebP, or GIF." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Images must be 6MB or smaller." }, { status: 400 });
  }
  if (!FOLDERS.has(folder)) {
    return NextResponse.json({ error: "Invalid upload folder." }, { status: 400 });
  }

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const path = `${folder}/${newId("img")}.${extension}`;
  const supabase = await createSupabaseServerClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from("media").upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (replaceUrl) {
    const previous = storagePathFromPublicUrl(replaceUrl);
    if (previous) await supabase.storage.from("media").remove([previous]);
  }

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl, path });
}

export async function DELETE(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  const path = storagePathFromPublicUrl(String(body.url ?? ""));
  if (!path) {
    return NextResponse.json({ error: "Not a storage object." }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from("media").remove([path]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
