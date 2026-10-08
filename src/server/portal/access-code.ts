import { createHash, randomBytes } from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** One-time portal access code shown after brief submit. */
export function generatePortalAccessCode(length = 10): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return out;
}

export function normalizePortalAccessCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function hashPortalAccessCode(code: string) {
  const normalized = normalizePortalAccessCode(code);
  return createHash("sha256").update(`helacode-portal-access:${normalized}`).digest("hex");
}

export function portalAccessCodeMatches(storedHash: string, input: string) {
  // Fail closed: empty, short, or sentinel hashes never authenticate.
  if (!storedHash || storedHash.length < 32 || storedHash === "pending-reissue") return false;
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const hashed = hashPortalAccessCode(input);
  if (hashed.length !== storedHash.length) return false;
  // Constant-time compare
  let mismatch = 0;
  for (let i = 0; i < hashed.length; i += 1) {
    mismatch |= hashed.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return mismatch === 0;
}
