import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { lessonImpact } from "@/lib/admin-courses";
import { jsonError } from "@/lib/http";

/** Whether learner results depend on this lesson (shown before confirming deletion). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/lessons/[id]/impact">) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const impact = await lessonImpact((await ctx.params).id);
  if (!impact) return jsonError(404, "Không tìm thấy bài học.");
  return NextResponse.json(impact);
}
