import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { logAndPublicError } from "@/lib/security/public-error";
import { isResumeToken, loadOnboarding, saveOnboarding, type OnboardingIntent } from "@/server/onboarding/store";

const intents = new Set<OnboardingIntent>(["save", "continue", "back", "submit"]);

export async function GET(request: Request) {
  if (isRateLimited(`onboarding-read:${requestClientIp(request)}`, 40, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment, then try again." }, { status: 429 });
  }
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!isResumeToken(token)) {
    return NextResponse.json({ ok: false, error: "This saved brief could not be found." }, { status: 404 });
  }
  try {
    const draft = await loadOnboarding(token);
    if (!draft) return NextResponse.json({ ok: false, error: "This saved brief could not be found." }, { status: 404 });
    // Never echo a resume token for submitted briefs.
    if (draft.submitted) {
      return NextResponse.json({
        ok: true,
        token: "",
        reference: draft.reference,
        step: draft.step,
        submitted: true,
        answers: {},
        estimate: draft.estimate,
      });
    }
    return NextResponse.json({ ok: true, ...draft });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("onboarding-get", error, "The brief could not be loaded.") },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const ip = requestClientIp(request);
  if (isRateLimited(`onboarding:${ip}`, 30, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment before saving again." }, { status: 429 });
  }

  let body: {
    token?: string;
    step?: number;
    answers?: unknown;
    intent?: string;
    startedAt?: number;
    website?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "The brief could not be read." }, { status: 400 });
  }

  if (body.website) return NextResponse.json({ ok: true, saved: false });
  if (!body.startedAt || Date.now() - Number(body.startedAt) < 1500) {
    return NextResponse.json({ ok: false, error: "Please take a moment with the brief." }, { status: 400 });
  }
  const intent = body.intent ?? "";
  if (!intents.has(intent as OnboardingIntent)) {
    return NextResponse.json({ ok: false, error: "The brief could not be saved." }, { status: 400 });
  }

  try {
    const draft = await saveOnboarding({
      token: body.token,
      step: Number(body.step) || 1,
      answers: body.answers,
      intent: intent as OnboardingIntent,
    });
    return NextResponse.json({ ok: true, ...draft });
  } catch (error) {
    const message = logAndPublicError("onboarding-post", error, "The brief could not be saved.");
    const status = /not be found|already been sent|Add your|Choose|Enter|Confirm|wait|required/i.test(message)
      ? 400
      : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
