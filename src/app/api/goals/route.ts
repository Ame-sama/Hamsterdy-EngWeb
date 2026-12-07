import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGoalWeek } from "@/lib/goal-store";
import { jsonError } from "@/lib/http";
import { ymd } from "@/lib/validation/goals";
import { MSG } from "@/lib/validation/auth";

/** The signed-in learner's goals and progress for the week containing ?week= (default: this week). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const week = new URL(req.url).searchParams.get("week");
  const parsed = week ? ymd.safeParse(week) : null;
  if (parsed && !parsed.success) return jsonError(400, "Tuần không hợp lệ.");

  try {
    return NextResponse.json(await getGoalWeek(user.id, parsed?.data));
  } catch (err) {
    console.error("goals week failed", err);
    return jsonError(500, MSG.serverError);
  }
}
