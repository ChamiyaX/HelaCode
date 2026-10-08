import { NextResponse } from "next/server";
import type { QuestionInput } from "@/lib/questions/types";
import { requireAdmin } from "@/server/cms/auth";
import {
  deleteQuestion,
  getAdminQuestion,
  setQuestionActive,
  updateQuestion,
} from "@/server/questions/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const question = await getAdminQuestion(id);
    if (!question) return NextResponse.json({ error: "Question not found." }, { status: 404 });
    return NextResponse.json(question);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: QuestionInput;
  try {
    body = (await request.json()) as QuestionInput;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  try {
    return NextResponse.json(await updateQuestion(id, body));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: { active?: boolean };
  try {
    body = (await request.json()) as { active?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  try {
    if (typeof body.active !== "boolean") {
      return NextResponse.json({ error: "Provide active true/false." }, { status: 400 });
    }
    const updated = await setQuestionActive(id, body.active);
    if (!updated) return NextResponse.json({ error: "Question not found." }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    await deleteQuestion(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
