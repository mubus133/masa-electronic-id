// Small in-memory limiter for public forms. Each server instance keeps its own
// counts, which is enough to slow down guessing and spam from one address.
const buckets = new Map<string, { count: number; first: number }>();

export function takeAttempt(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now - entry.first > windowMs) {
    buckets.set(key, { count: 1, first: now });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}
