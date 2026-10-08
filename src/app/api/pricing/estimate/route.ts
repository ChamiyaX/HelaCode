import { NextResponse } from "next/server";
import { sanitizeAnswers } from "@/lib/onboarding/engine";
import { evaluateEstimate } from "@/lib/pricing/engine";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { loadActiveOnboardingCatalog } from "@/server/questions/store";
import { listActivePricingRules } from "@/server/pricing/rules";

/**
 * Public live estimate — returns computed totals only, never the pricing rule book.
 */
export async function POST(request: Request) {
  const ip = requestClientIp(request);
  if (isRateLimited(`pricing-estimate:${ip}`, 90, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Too many requests." }, { status: 429 });
  }

  let body: { answers?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  try {
    const catalog = await loadActiveOnboardingCatalog();
    const answers = sanitizeAnswers(body.answers, catalog);
    const rules = await listActivePricingRules();
    const estimate = evaluateEstimate(rules, answers);
    return NextResponse.json({
      ok: true,
      estimate: {
        total: estimate.total,
        currency: estimate.currency,
        hasEstimate: estimate.hasEstimate,
        isCustomQuote: estimate.isCustomQuote,
        lines: estimate.lines.map((line) => ({
          label: line.label,
          kind: line.kind,
          amount: line.amount,
          custom: line.custom,
        })),
        subtotal: estimate.subtotal,
      },
    });
  } catch (error) {
    console.error("[pricing-estimate]", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Estimate unavailable." }, { status: 500 });
  }
}
