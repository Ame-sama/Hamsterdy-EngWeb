import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { examImpact } from "@/lib/admin-exams";
import { jsonError } from "@/lib/http";

/** Submissions that depend on this exam (shown before editing questions or deleting). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/exams/[id]/impact">) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const impact = await examImpact((await ctx.params).id);
  if (!impact) return jsonError(404, "Không tìm thấy đề thi.");
  return NextResponse.json(impact);
}
