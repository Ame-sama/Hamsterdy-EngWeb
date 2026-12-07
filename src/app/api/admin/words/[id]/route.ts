import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError } from "@/lib/admin-courses";
import { reviewWord } from "@/lib/admin-words";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";
import { wordReviewSchema } from "@/lib/validation/admin";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/words/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = wordReviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  try {
    await reviewWord((await ctx.params).id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    console.error("admin word review failed", err);
    return jsonError(500, MSG.serverError);
  }
}
