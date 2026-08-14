import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getTelegramAdminStatus, saveTelegramEnabled, sendAdminTelegramTest } from "@/server/cms/telegram";
import { isRateLimited } from "@/lib/rate-limit";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json({ telegram: await getTelegramAdminStatus() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { enabled?: boolean };
  try {
    body = (await request.json()) as { enabled?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid Telegram payload." }, { status: 400 });
  }
  try {
    await saveTelegramEnabled(Boolean(body.enabled));
    return NextResponse.json({
      telegram: await getTelegramAdminStatus(),
      message: "Telegram settings saved.",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function POST() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  if (isRateLimited(`telegram-test:${gate.session.email}`, 6, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before sending another test." }, { status: 429 });
  }
  try {
    const result = await sendAdminTelegramTest();
    if (!result.ok) {
      return NextResponse.json({ error: result.error, telegram: await getTelegramAdminStatus() }, { status: 400 });
    }
    return NextResponse.json({
      message: "Test notification sent.",
      telegram: await getTelegramAdminStatus(),
    });
  } catch {
    return NextResponse.json({ error: "Could not send the test notification." }, { status: 502 });
  }
}
