import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { courseImpact } from "@/lib/admin-courses";
import { jsonError } from "@/lib/http";

/** How much learner data a course deletion would touch (shown before confirming). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/courses/[id]/impact">) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const impact = await courseImpact((await ctx.params).id);
  if (!impact) return jsonError(404, "Không tìm thấy khóa học.");
  return NextResponse.json(impact);
}
