/**
 * Best-effort client IP for rate limiting.
 * Prefer platform-set headers; avoid trusting only the first X-Forwarded-For hop
 * (easily spoofed by clients).
 */
export function requestClientIp(request: Request): string {
  const vercel = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    // When proxies append, the rightmost entry is closest to our edge.
    if (parts.length) return parts[parts.length - 1]!;
  }

  return "unknown";
}
