import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { GoalError, saveGoalPlan } from "@/lib/goal-store";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { planInputSchema } from "@/lib/validation/goals";

/** Save the weekly goal template from a Monday onward. */
export async function PUT(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`goals-write:${user.id}`, 60, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = planInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, parsed.error.issues[0].message, fieldErrors);
  }
  try {
    await saveGoalPlan(user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof GoalError) return jsonError(err.status, err.message);
    console.error("goal plan save failed", err);
    return jsonError(500, MSG.serverError);
  }
}
