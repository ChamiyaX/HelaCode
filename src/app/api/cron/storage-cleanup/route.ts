import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runStorageCleanup } from "@/server/storage/cleanup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Scheduled by Vercel Cron (see vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const report = await runStorageCleanup({ dryRun: false });
    const summary = report.buckets.map((bucket) => ({ ...bucket, orphanFiles: undefined }));
    console.info("storage-cleanup", JSON.stringify({ ranAt: report.ranAt, buckets: summary }));
    return NextResponse.json({ ranAt: report.ranAt, buckets: summary, brokenRecords: report.brokenRecords.length });
  } catch (error) {
    console.error("storage-cleanup failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Cleanup failed." }, { status: 500 });
  }
}
