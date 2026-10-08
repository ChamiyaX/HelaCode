const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

function pruneStale(now: number, windowMs: number) {
  if (hits.size < MAX_KEYS) return;
  for (const [key, times] of hits) {
    const recent = times.filter((time) => now - time < windowMs);
    if (recent.length === 0) hits.delete(key);
    else hits.set(key, recent);
  }
  // Hard cap if still oversized (e.g. unique junk keys).
  if (hits.size > MAX_KEYS) {
    const excess = hits.size - Math.floor(MAX_KEYS * 0.8);
    const keys = hits.keys();
    for (let i = 0; i < excess; i += 1) {
      const next = keys.next();
      if (next.done) break;
      hits.delete(next.value);
    }
  }
}

export function isRateLimited(key: string, limit = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  pruneStale(now, windowMs);
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

/** Record a failed attempt without counting successes against the limit. */
export function recordRateLimitHit(key: string, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  pruneStale(now, windowMs);
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  recent.push(now);
  hits.set(key, recent);
}

export function isRateLimitedReadonly(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  return recent.length >= limit;
}
