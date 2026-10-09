import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { runStorageCleanup } from "@/server/storage/cleanup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Read-only scan: reports what a cleanup would remove. */
export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await runStorageCleanup({ dryRun: true }));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scan failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let removeBrokenRecords = false;
  try {
    const body = (await request.json()) as { removeBrokenRecords?: unknown };
    removeBrokenRecords = body.removeBrokenRecords === true;
  } catch {
    removeBrokenRecords = false;
  }
  try {
    return NextResponse.json(await runStorageCleanup({ dryRun: false, removeBrokenRecords }));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Cleanup failed." }, { status: 500 });
  }
}
