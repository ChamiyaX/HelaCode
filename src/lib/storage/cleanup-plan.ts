export const STORAGE_BUCKETS = ["project-files", "media"] as const;
export type StorageBucketName = (typeof STORAGE_BUCKETS)[number];

/** Objects younger than this are never deleted: an upload may not be linked to its record yet. */
export const GRACE_MS: Record<StorageBucketName, number> = {
  "project-files": 24 * 60 * 60 * 1000,
  media: 72 * 60 * 60 * 1000,
};

/** Hard ceiling per bucket per run so one pass can never wipe a bucket. */
export const MAX_DELETIONS_PER_RUN = 500;

export type StorageObject = {
  path: string;
  size: number;
  createdAt: string | null;
};

export type OrphanPlan = {
  referenced: StorageObject[];
  orphans: StorageObject[];
  skippedRecent: StorageObject[];
};

export function planOrphans(input: {
  objects: StorageObject[];
  isReferenced: (path: string) => boolean;
  graceMs: number;
  now: number;
}): OrphanPlan {
  const plan: OrphanPlan = { referenced: [], orphans: [], skippedRecent: [] };
  for (const object of input.objects) {
    if (input.isReferenced(object.path)) {
      plan.referenced.push(object);
      continue;
    }
    const created = object.createdAt ? Date.parse(object.createdAt) : Number.NaN;
    // Unknown age is treated as recent: never delete what we cannot date.
    if (!Number.isFinite(created) || input.now - created < input.graceMs) {
      plan.skippedRecent.push(object);
      continue;
    }
    plan.orphans.push(object);
  }
  return plan;
}

export function findMissingRecords<T extends { storagePath: string }>(records: T[], objectPaths: Set<string>): T[] {
  return records.filter((record) => !objectPaths.has(record.storagePath));
}

/** Pulls storage paths out of a `project_answers.value_text` file answer (`[{path,name}]`). */
export function pathsFromFileAnswer(raw: string): string[] {
  const text = raw.trim();
  if (!text.startsWith("[")) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    const paths: string[] = [];
    for (const entry of parsed) {
      if (entry && typeof entry === "object" && typeof (entry as { path?: unknown }).path === "string") {
        paths.push((entry as { path: string }).path);
      }
    }
    return paths;
  } catch {
    return [];
  }
}

/** Builds a matcher from the JSON of every row that may embed public media URLs. */
export function createMediaReferenceMatcher(rowsJson: string[]) {
  const haystack = rowsJson.join("\n");
  const decoded = safeDecode(haystack);
  return (path: string) => {
    if (!path) return false;
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    return haystack.includes(path) || haystack.includes(encoded) || decoded.includes(path);
  };
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export type BucketReport = {
  bucket: StorageBucketName;
  objects: number;
  bytes: number;
  referenced: number;
  orphans: number;
  orphanBytes: number;
  skippedRecent: number;
  deleted: number;
  freedBytes: number;
  truncated: boolean;
  orphanFiles: { path: string; size: number; createdAt: string | null }[];
  error?: string;
};

export type BrokenRecord = {
  id: string;
  projectId: string;
  name: string;
  storagePath: string;
};

export type StorageReport = {
  dryRun: boolean;
  ranAt: string;
  buckets: BucketReport[];
  brokenRecords: BrokenRecord[];
  removedRecords: number;
};
