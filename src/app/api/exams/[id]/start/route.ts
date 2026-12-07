import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ExamError, startAttempt } from "@/lib/exams";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

/** Start or resume an attempt. Questions are returned without answers or explanations. */
export async function POST(req: Request, ctx: RouteContext<"/api/exams/[id]/start">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`exam-start:${user.id}`, 30, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  try {
    return NextResponse.json(await startAttempt(user.id, (await ctx.params).id));
  } catch (err) {
    if (err instanceof ExamError) return jsonError(err.status, err.message);
    console.error("start attempt failed", err);
    return jsonError(500, MSG.serverError);
  }
}
