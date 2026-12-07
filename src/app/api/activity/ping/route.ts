import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { creditLessonTime } from "@/lib/catalog";
import { recordPing } from "@/lib/goal-store";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { pingSchema } from "@/lib/validation/goals";

/**
 * Heartbeat from a visible learning page every 30s; credits half a minute.
 * At most one ping per 25s per learner, and a daily cap per activity.
 * With a lessonId, the time also counts that lesson towards today's goals.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = pingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Dữ liệu không hợp lệ.");

  const limit = await rateLimit(`ping:${user.id}`, 1, 25 * 1000);
  if (!limit.ok) return jsonError(429, "Quá nhiều yêu cầu.");

  const total = await recordPing(user.id, parsed.data.kind);
  // Only lessons the learner opened have a progress row, so other ids do nothing.
  if (parsed.data.lessonId) await creditLessonTime(user.id, parsed.data.lessonId);
  return NextResponse.json({ ok: true, minutes: total, capped: total === null });
}
