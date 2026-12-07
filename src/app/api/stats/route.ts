import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/dashboard";
import { jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

/** Dashboard statistics for the signed-in learner. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");
  try {
    return NextResponse.json(await getDashboardStats(user.id));
  } catch (err) {
    console.error("stats failed", err);
    return jsonError(500, MSG.serverError);
  }
}
