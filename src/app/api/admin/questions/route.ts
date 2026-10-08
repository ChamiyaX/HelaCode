import { NextResponse } from "next/server";
import type { QuestionInput } from "@/lib/questions/types";
import { requireAdmin } from "@/server/cms/auth";
import {
  createQuestion,
  listAdminQuestions,
  reorderQuestions,
  seedQuestionsFromCatalogIfEmpty,
} from "@/server/questions/store";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("seed") === "1") {
      return NextResponse.json(await seedQuestionsFromCatalogIfEmpty());
    }
    return NextResponse.json(await listAdminQuestions());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: QuestionInput & { reorder?: string[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  try {
    if (Array.isArray(body.reorder)) {
      return NextResponse.json(await reorderQuestions(body.reorder));
    }
    const created = await createQuestion(body);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
