import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import {
  deletePricingRule,
  getPricingRule,
  setPricingRuleActive,
  updatePricingRule,
} from "@/server/pricing/rules";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const rule = await getPricingRule(id);
    if (!rule) return NextResponse.json({ error: "Rule not found." }, { status: 404 });
    return NextResponse.json(rule);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "Missing rule id." }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid pricing rule." }, { status: 400 });
  }

  try {
    return NextResponse.json(await updatePricingRule(id, body));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "Missing rule id." }, { status: 400 });

  let body: { active?: boolean };
  try {
    body = (await request.json()) as { active?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid status payload." }, { status: 400 });
  }
  if (typeof body.active !== "boolean") {
    return NextResponse.json({ error: "Active must be true or false." }, { status: 400 });
  }

  try {
    return NextResponse.json(await setPricingRuleActive(id, body.active));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "Missing rule id." }, { status: 400 });
  try {
    await deletePricingRule(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
