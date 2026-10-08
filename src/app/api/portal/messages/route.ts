import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { listPortalMessages, markPortalMessagesRead, sendPortalMessage } from "@/server/messages/store";

export async function GET() {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  try {
    await markPortalMessagesRead(auth.session.projectId);
    const messages = await listPortalMessages(auth.session.projectId);
    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-messages", error, "Could not load messages.") },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  if (isRateLimited(`portal-messages:${auth.session.projectId}`, 60, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before sending more messages." }, { status: 429 });
  }
  try {
    const form = await request.formData();
    const fileValue = form.get("file");
    const message = await sendPortalMessage({
      projectId: auth.session.projectId,
      kind: String(form.get("kind") ?? "general"),
      body: String(form.get("body") ?? ""),
      file: fileValue instanceof File ? fileValue : null,
    });
    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-messages-send", error, "Could not send message.") },
      { status: 400 },
    );
  }
}
