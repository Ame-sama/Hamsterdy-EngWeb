import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { clearGoalDay, GoalError, saveGoalDay } from "@/lib/goal-store";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { dayInputSchema, ymd } from "@/lib/validation/goals";

type Ctx = RouteContext<"/api/goals/day/[date]">;

async function guard(req: Request, ctx: Ctx) {
  if (!isSameOrigin(req)) return { response: forbiddenOrigin() };
  const user = await getCurrentUser();
  if (!user) return { response: jsonError(401, "Bạn chưa đăng nhập.") };
  const limit = await rateLimit(`goals-write:${user.id}`, 60, 60 * 1000);
  if (!limit.ok) return { response: jsonError(429, MSG.tooManyRequests) };
  const date = ymd.safeParse((await ctx.params).date);
  if (!date.success) return { response: jsonError(400, "Ngày không hợp lệ.") };
  return { userId: user.id, date: date.data };
}

function fail(err: unknown) {
  if (err instanceof GoalError) return jsonError(err.status, err.message);
  console.error("goal day save failed", err);
  return jsonError(500, MSG.serverError);
}

/** Set this day's own goals (or mark it a rest day). */
export async function PUT(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if ("response" in g) return g.response;
  const parsed = dayInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, parsed.error.issues[0].message);
  try {
    await saveGoalDay(g.userId, g.date, parsed.data.items, !!parsed.data.off);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return fail(err);
  }
}

/** Remove this day's own goals so it follows the weekly plan. */
export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if ("response" in g) return g.response;
  try {
    await clearGoalDay(g.userId, g.date);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return fail(err);
  }
}
