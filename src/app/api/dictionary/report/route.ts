import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { reportWord } from "@/lib/dictionary";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { normalizeWord } from "@/lib/lemma";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

const reportSchema = z.object({ headword: z.string().trim().min(1).max(64) });

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = reportSchema.safeParse(await req.json().catch(() => null));
  const headword = parsed.success ? normalizeWord(parsed.data.headword) : null;
  if (!headword) return jsonError(400, "Từ không hợp lệ.");

  const overall = await rateLimit(`report:${user.id}`, 30, 60 * 60 * 1000);
  if (!overall.ok) return jsonError(429, MSG.tooManyRequests);

  // Count at most one report per user per word per day; repeats still succeed.
  const once = await rateLimit(`report:${user.id}:${headword}`, 1, 24 * 60 * 60 * 1000);
  if (once.ok && !(await reportWord(headword))) {
    return jsonError(404, "Không tìm thấy từ này.");
  }
  return NextResponse.json({ ok: true });
}
