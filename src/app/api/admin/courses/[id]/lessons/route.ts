import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { createLesson } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { lessonSchema } from "@/lib/validation/admin";

export async function POST(req: Request, ctx: RouteContext<"/api/admin/courses/[id]/lessons">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = lessonSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const id = await createLesson((await ctx.params).id, parsed.data);
  if (!id) return jsonError(404, "Không tìm thấy khóa học.");
  return NextResponse.json({ id }, { status: 201 });
}
