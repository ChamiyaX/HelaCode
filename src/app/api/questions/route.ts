import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { logAndPublicError } from "@/lib/security/public-error";
import { loadPublicQuestionnaire } from "@/server/questions/store";

/**
 * Public questionnaire for Start a Project.
 * Returns DB-backed questions with answer types and question_conditions.
 */
export async function GET(request: Request) {
  if (isRateLimited(`questions:${requestClientIp(request)}`, 60, 10 * 60 * 1000)) {
    return NextResponse.json(
      { ok: false, error: "Please wait a moment, then try again.", steps: [], questions: [] },
      { status: 429 },
    );
  }
  try {
    const questionnaire = await loadPublicQuestionnaire();
    if (!questionnaire.questions.length) {
      return NextResponse.json(
        {
          ok: false,
          error: "No active questions are configured yet.",
          steps: [],
          questions: [],
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ ok: true, ...questionnaire });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: logAndPublicError("questions", error, "The questionnaire could not be loaded."),
        steps: [],
        questions: [],
      },
      { status: 500 },
    );
  }
}
