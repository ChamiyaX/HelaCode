import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/service";
import {
  GRACE_MS,
  MAX_DELETIONS_PER_RUN,
  STORAGE_BUCKETS,
  createMediaReferenceMatcher,
  findMissingRecords,
  pathsFromFileAnswer,
  planOrphans,
  type BrokenRecord,
  type BucketReport,
  type StorageBucketName,
  type StorageObject,
  type StorageReport,
} from "@/lib/storage/cleanup-plan";

const PAGE = 100;
const MAX_LISTED = 20000;
const MAX_DEPTH = 6;
const DELETE_BATCH = 100;
const ROW_PAGE = 1000;

/** Tables whose rows may embed public `media` bucket URLs. */
const MEDIA_TABLES = [
  "profiles",
  "site_settings",
  "social_links",
  "projects",
  "project_images",
  "demos",
  "demo_images",
  "packages",
  "services",
  "portfolio_stats",
];

type Client = SupabaseClient;

type ListEntry = {
  id: string | null;
  name: string;
  created_at?: string | null;
  metadata?: { size?: number } | null;
};

async function listAll(client: Client, bucket: string) {
  const objects: StorageObject[] = [];
  let truncated = false;

  async function walk(prefix: string, depth: number): Promise<void> {
    let offset = 0;
    for (;;) {
      const { data, error } = await client.storage.from(bucket).list(prefix, {
        limit: PAGE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) throw new Error(`Could not list ${bucket}/${prefix}: ${error.message}`);
      const entries = (data ?? []) as ListEntry[];
      for (const entry of entries) {
        const path = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.id === null) {
          if (depth < MAX_DEPTH) await walk(path, depth + 1);
          else truncated = true;
          continue;
        }
        if (entry.name.startsWith(".emptyFolderPlaceholder")) continue;
        objects.push({ path, size: Number(entry.metadata?.size ?? 0), createdAt: entry.created_at ?? null });
        if (objects.length >= MAX_LISTED) {
          truncated = true;
          return;
        }
      }
      if (entries.length < PAGE || truncated) return;
      offset += PAGE;
    }
  }

  await walk("", 0);
  return { objects, truncated };
}

function isMissingTable(error: { code?: string; message?: string }) {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache/i.test(error.message ?? "")
  );
}

async function fetchRows(client: Client, table: string, columns: string) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += ROW_PAGE) {
    const { data, error } = await client.from(table).select(columns).range(from, from + ROW_PAGE - 1);
    if (error) {
      if (isMissingTable(error)) return rows;
      throw new Error(`Could not read ${table}: ${error.message}`);
    }
    const page = (data ?? []) as unknown as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < ROW_PAGE) return rows;
  }
}

async function projectFileReferences(client: Client) {
  const [files, answers] = await Promise.all([
    fetchRows(client, "project_files", "id, project_id, name, storage_path"),
    fetchRows(client, "project_answers", "value_text"),
  ]);
  const referenced = new Set<string>();
  const records: (BrokenRecord & { storagePath: string })[] = [];
  for (const row of files) {
    const path = String(row.storage_path ?? "");
    if (!path) continue;
    referenced.add(path);
    records.push({
      id: String(row.id),
      projectId: String(row.project_id ?? ""),
      name: String(row.name ?? ""),
      storagePath: path,
    });
  }
  for (const row of answers) {
    for (const path of pathsFromFileAnswer(String(row.value_text ?? ""))) referenced.add(path);
  }
  return { isReferenced: (path: string) => referenced.has(path), records };
}

async function mediaReferences(client: Client) {
  const json: string[] = [];
  for (const table of MEDIA_TABLES) {
    for (const row of await fetchRows(client, table, "*")) json.push(JSON.stringify(row));
  }
  return createMediaReferenceMatcher(json);
}

async function removeObjects(client: Client, bucket: string, paths: string[]) {
  const removed: string[] = [];
  for (let index = 0; index < paths.length; index += DELETE_BATCH) {
    const batch = paths.slice(index, index + DELETE_BATCH);
    const { data, error } = await client.storage.from(bucket).remove(batch);
    if (error) throw new Error(`Could not delete from ${bucket}: ${error.message}`);
    const gone = new Set((data ?? []).map((item) => item.name));
    removed.push(...batch.filter((path) => gone.has(path)));
  }
  return removed;
}

function emptyReport(bucket: StorageBucketName): BucketReport {
  return {
    bucket,
    objects: 0,
    bytes: 0,
    referenced: 0,
    orphans: 0,
    orphanBytes: 0,
    skippedRecent: 0,
    deleted: 0,
    freedBytes: 0,
    truncated: false,
    orphanFiles: [],
  };
}

async function cleanBucket(
  client: Client,
  bucket: StorageBucketName,
  dryRun: boolean,
  now: number,
): Promise<{ report: BucketReport; brokenRecords: BrokenRecord[] }> {
  const report = emptyReport(bucket);
  let brokenRecords: BrokenRecord[] = [];
  try {
    // List first, then read references: anything uploaded after the listing is never a candidate.
    const listing = await listAll(client, bucket);
    report.truncated = listing.truncated;
    report.objects = listing.objects.length;
    report.bytes = listing.objects.reduce((sum, item) => sum + item.size, 0);

    let isReferenced: (path: string) => boolean;
    if (bucket === "project-files") {
      const refs = await projectFileReferences(client);
      isReferenced = refs.isReferenced;
      if (!listing.truncated) {
        brokenRecords = findMissingRecords(refs.records, new Set(listing.objects.map((item) => item.path)));
      }
    } else {
      isReferenced = await mediaReferences(client);
    }

    const plan = planOrphans({ objects: listing.objects, isReferenced, graceMs: GRACE_MS[bucket], now });
    report.referenced = plan.referenced.length;
    report.skippedRecent = plan.skippedRecent.length;
    report.orphans = plan.orphans.length;
    report.orphanBytes = plan.orphans.reduce((sum, item) => sum + item.size, 0);
    report.orphanFiles = plan.orphans.slice(0, 200);

    if (!dryRun && plan.orphans.length) {
      const batch = plan.orphans.slice(0, MAX_DELETIONS_PER_RUN);
      const sizes = new Map(batch.map((item) => [item.path, item.size]));
      const removed = await removeObjects(client, bucket, batch.map((item) => item.path));
      report.deleted = removed.length;
      report.freedBytes = removed.reduce((sum, path) => sum + (sizes.get(path) ?? 0), 0);
    }
  } catch (error) {
    report.error = error instanceof Error ? error.message : "Cleanup failed.";
  }
  return { report, brokenRecords };
}

export async function runStorageCleanup(options: { dryRun: boolean; removeBrokenRecords?: boolean }): Promise<StorageReport> {
  const client = createServiceClient() as Client;
  const now = Date.now();
  const buckets: BucketReport[] = [];
  let brokenRecords: BrokenRecord[] = [];

  for (const bucket of STORAGE_BUCKETS) {
    const result = await cleanBucket(client, bucket, options.dryRun, now);
    buckets.push(result.report);
    brokenRecords = brokenRecords.concat(result.brokenRecords);
  }

  let removedRecords = 0;
  if (!options.dryRun && options.removeBrokenRecords && brokenRecords.length) {
    const ids = brokenRecords.map((record) => record.id);
    for (let index = 0; index < ids.length; index += DELETE_BATCH) {
      const { error, count } = await client
        .from("project_files")
        .delete({ count: "exact" })
        .in("id", ids.slice(index, index + DELETE_BATCH));
      if (!error) removedRecords += count ?? 0;
    }
  }

  return {
    dryRun: options.dryRun,
    ranAt: new Date(now).toISOString(),
    buckets,
    brokenRecords: brokenRecords.slice(0, 200),
    removedRecords,
  };
}
