import { connectDB } from "@/lib/db";
import { RateLimit } from "@/models";

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

/**
 * Fixed-window counter stored in MongoDB. Each window gets its own document
 * (key + window index); the TTL index on expiresAt removes old windows.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  await connectDB();
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const windowKey = `${key}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowMs);

  const bump = () =>
    RateLimit.findOneAndUpdate(
      { key: windowKey },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" }
    )
      .select("count")
      .lean();

  let doc;
  try {
    doc = await bump();
  } catch (err) {
    // Two concurrent upserts can race on the unique key; the retry updates.
    if ((err as { code?: number }).code !== 11000) throw err;
    doc = await bump();
  }

  const count = doc?.count ?? 1;
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.ceil((expiresAt.getTime() - now) / 1000),
  };
}

/**
 * Counter that starts at its first use and lasts ttlMs, not tied to clock
 * windows: for budgets of one operation (e.g. one import), which must not
 * reset when the operation happens to cross a window boundary.
 */
export async function countUse(key: string, limit: number, ttlMs: number): Promise<RateLimitResult> {
  await connectDB();
  const now = Date.now();
  const bump = () =>
    RateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now + ttlMs) } },
      { upsert: true, returnDocument: "after" }
    )
      .select("count expiresAt")
      .lean();

  let doc;
  try {
    doc = await bump();
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    doc = await bump();
  }

  const count = doc?.count ?? 1;
  const expiresAt = doc?.expiresAt ? new Date(doc.expiresAt).getTime() : now + ttlMs;
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.max(0, Math.ceil((expiresAt - now) / 1000)),
  };
}
