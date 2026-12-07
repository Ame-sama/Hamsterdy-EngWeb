import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { lookupWord } from "@/lib/dictionary";
import { jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

const querySchema = z.object({ word: z.string().trim().min(1).max(64) });

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`dict:${user.id}`, 60, 60 * 1000);
  if (!limit.ok) {
    return jsonError(429, MSG.tooManyRequests, undefined, { "Retry-After": String(limit.retryAfterSec) });
  }

  const params = req.nextUrl.searchParams;
  const parsed = querySchema.safeParse({ word: params.get("word") ?? "" });
  if (!parsed.success) return jsonError(400, "Từ không hợp lệ.");

  try {
    const result = await lookupWord(parsed.data.word);
    if (result.status === "notword") return jsonError(404, "Không phải từ tiếng Anh.");
    if (result.status === "error") return jsonError(503, result.message);
    return NextResponse.json({ entry: result.entry });
  } catch (err) {
    console.error("dictionary lookup failed", err);
    return jsonError(500, MSG.serverError);
  }
}
