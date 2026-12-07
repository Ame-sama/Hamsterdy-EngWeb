import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { deleteLesson, updateLesson } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { lessonSchema } from "@/lib/validation/admin";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/lessons/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = lessonSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  if (!(await updateLesson((await ctx.params).id, parsed.data))) return jsonError(404, "Không tìm thấy bài học.");
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/lessons/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  if (!(await deleteLesson((await ctx.params).id))) return jsonError(404, "Không tìm thấy bài học.");
  return NextResponse.json({ ok: true });
}
