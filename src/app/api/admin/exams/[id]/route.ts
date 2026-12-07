import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError } from "@/lib/admin-courses";
import { deleteExam, updateExamMeta } from "@/lib/admin-exams";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";
import { examMetaSchema } from "@/lib/validation/admin";

function handle(err: unknown) {
  if (err instanceof AdminInputError) return jsonError(err.status, err.message);
  console.error("admin exam failed", err);
  return jsonError(500, MSG.serverError);
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/exams/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = examMetaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  try {
    await updateExamMeta((await ctx.params).id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handle(err);
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/exams/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  try {
    await deleteExam((await ctx.params).id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handle(err);
  }
}
