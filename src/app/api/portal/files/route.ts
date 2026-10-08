import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { listPortalProjectFiles, uploadPortalProjectFile } from "@/server/files/store";

export async function GET() {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  try {
    return NextResponse.json(await listPortalProjectFiles(auth.session.projectId));
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-files", error, "Could not load files.") },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  if (isRateLimited(`portal-files:${auth.session.projectId}`, 30, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before uploading more files." }, { status: 429 });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    const category = String(form.get("category") ?? "");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a file." }, { status: 400 });
    }
    const created = await uploadPortalProjectFile({
      projectId: auth.session.projectId,
      category,
      file,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-files-upload", error, "Upload failed.") },
      { status: 400 },
    );
  }
}
