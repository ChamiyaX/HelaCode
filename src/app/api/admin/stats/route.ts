import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getPortfolioStats, savePortfolioStats } from "@/server/cms/repo";
import type { PortfolioStat } from "@/lib/stats";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json({ stats: await getPortfolioStats() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { stats?: PortfolioStat[] };
  try {
    body = (await request.json()) as { stats?: PortfolioStat[] };
  } catch {
    return NextResponse.json({ error: "Invalid statistics payload." }, { status: 400 });
  }
  try {
    const stats = await savePortfolioStats(body.stats);
    return NextResponse.json({ stats, message: "Statistics updated successfully." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
