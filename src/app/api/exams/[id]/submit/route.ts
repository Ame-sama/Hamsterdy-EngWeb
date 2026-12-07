import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ExamError, submitAttempt } from "@/lib/exams";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

/** Grade the in-progress attempt on the server from its saved answers. */
export async function POST(req: Request, ctx: RouteContext<"/api/exams/[id]/submit">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  try {
    const attemptId = await submitAttempt(user.id, (await ctx.params).id);
    return NextResponse.json({ attemptId });
  } catch (err) {
    if (err instanceof ExamError) return jsonError(err.status, err.message);
    console.error("submit attempt failed", err);
    return jsonError(500, MSG.serverError);
  }
}
