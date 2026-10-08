import { NextResponse } from "next/server";
import { validateInquiry, type InquiryPayload } from "@/lib/contact";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { notifyEnquiryTelegram } from "@/server/cms/telegram";

const MIN_FILL_MS = 2500;

function readPayload(input: Record<string, unknown>): InquiryPayload {
  const text = (key: string) => String(input[key] ?? "").trim();

  return {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    company: text("company"),
    websiteType: text("websiteType"),
    package: text("package"),
    demo: text("demo"),
    budget: text("budget"),
    description: text("description"),
    project: text("project") || undefined,
    startedAt: Number(input.startedAt) || 0,
    website: text("website"),
  };
}

export async function POST(request: Request) {
  const ip = requestClientIp(request);

  if (isRateLimited(`inquiry:${ip}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { ok: false, error: "Please wait a moment before sending another brief." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "The brief could not be read." }, { status: 400 });
  }

  const payload = readPayload(body);

  if (payload.website) {
    return NextResponse.json({ ok: true });
  }

  if (!payload.startedAt || Date.now() - payload.startedAt < MIN_FILL_MS) {
    return NextResponse.json({ ok: false, error: "Please take a moment with the brief." }, { status: 400 });
  }

  const invalid = validateInquiry(payload);
  if (invalid) {
    return NextResponse.json({ ok: false, error: invalid }, { status: 400 });
  }

  if (isSupabaseConfigured() && isServiceRoleConfigured()) {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("enquiries")
      .insert({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        business: payload.company,
        website_type: payload.websiteType,
        package: payload.package,
        demo: payload.demo,
        project: payload.project ?? null,
        budget: payload.budget,
        message: payload.description,
        status: "New",
      })
      .select("id, created_at")
      .single();
    if (error) {
      return NextResponse.json(
        { ok: false, error: "The studio could not receive the brief just now. Please try again." },
        { status: 500 },
      );
    }

    const saved = data as { id?: string; created_at?: string } | null;
    if (saved?.id) {
      const service = [payload.websiteType, payload.package, payload.demo].filter(Boolean).join(" · ");
      const { notifyContactEnquiry } = await import("@/server/notifications/events");
      notifyContactEnquiry({
        enquiryId: saved.id,
        name: payload.name,
        email: payload.email,
      });
      await notifyEnquiryTelegram({
        id: saved.id,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        service,
        message: payload.description,
        createdAt: saved.created_at,
      });
    }
  } else if (isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "The studio could not receive the brief just now. Please try again." },
      { status: 503 },
    );
  }

  const webhook = process.env.INQUIRY_WEBHOOK_URL;
  const secret = process.env.INQUIRY_WEBHOOK_SECRET;

  if (webhook) {
    const delivered = await fetch(webhook, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        source: "helacode-contact",
        receivedAt: new Date().toISOString(),
        payload: {
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          company: payload.company,
          websiteType: payload.websiteType,
          package: payload.package,
          demo: payload.demo,
          budget: payload.budget,
          description: payload.description,
          project: payload.project,
        },
      }),
    });

    if (!delivered.ok) {
      return NextResponse.json(
        { ok: false, error: "The studio could not receive the brief just now. Please try again." },
        { status: 502 },
      );
    }
  } else if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return NextResponse.json(
      { ok: false, error: "The studio could not receive the brief just now. Please try again." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true });
}
