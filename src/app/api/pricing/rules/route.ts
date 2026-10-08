import { NextResponse } from "next/server";

/**
 * Public rule book removed — commercial logic stays server-side.
 * Use POST /api/pricing/estimate with questionnaire answers.
 */
export async function GET() {
  return NextResponse.json(
    {
      ok: false,
      error: "Pricing rules are not publicly available. Use /api/pricing/estimate.",
      rules: [],
    },
    { status: 403 },
  );
}
