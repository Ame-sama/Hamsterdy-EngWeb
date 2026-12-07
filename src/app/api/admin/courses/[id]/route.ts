import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { deleteCourse, updateCourse } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { courseSchema } from "@/lib/validation/admin";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/courses/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = courseSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  if (!(await updateCourse((await ctx.params).id, parsed.data))) return jsonError(404, "Không tìm thấy khóa học.");
  return NextResponse.json({ ok: true });
}

/** Deletes the course and its lessons. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/courses/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  if (!(await deleteCourse((await ctx.params).id))) return jsonError(404, "Không tìm thấy khóa học.");
  return NextResponse.json({ ok: true });
}
