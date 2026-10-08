import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { logAndPublicError } from "@/lib/security/public-error";
import { addOnboardingFile, removeOnboardingFile } from "@/server/onboarding/store";

const MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);

export async function POST(request: Request) {
  if (isRateLimited(`onboarding-upload:${requestClientIp(request)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment before uploading again." }, { status: 429 });
  }
  const form = await request.formData();
  const file = form.get("file");
  const token = String(form.get("token") ?? "");
  const field = String(form.get("field") ?? "");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Choose a file to upload." }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ ok: false, error: "Use a PNG, JPG, WEBP, GIF, or PDF." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "Each file must be 6MB or smaller." }, { status: 400 });
  }
  try {
    const result = await addOnboardingFile({ token, field, file });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("onboarding-upload", error, "The file could not be uploaded.") },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  if (isRateLimited(`onboarding-upload:${requestClientIp(request)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment, then try again." }, { status: 429 });
  }
  let body: { token?: string; field?: string; path?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "The file could not be removed." }, { status: 400 });
  }
  try {
    const result = await removeOnboardingFile({
      token: String(body.token ?? ""),
      field: String(body.field ?? ""),
      path: String(body.path ?? ""),
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("onboarding-upload-delete", error, "The file could not be removed.") },
      { status: 400 },
    );
  }
}
