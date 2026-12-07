import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError, clearLessonMedia, setLessonMediaFile, setLessonMediaYouTube } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

const mediaSchema = z.discriminatedUnion("kind", [
  // Key returned by /api/uploads/sign after the browser uploaded straight to R2.
  z.object({ kind: z.literal("FILE"), key: z.string().min(1).max(300) }),
  z.object({ kind: z.literal("YOUTUBE"), url: z.string().trim().min(1).max(300) }),
]);

function handle(err: unknown) {
  if (err instanceof AdminInputError) return jsonError(err.status, err.message);
  console.error("lesson media failed", err);
  return jsonError(500, MSG.serverError);
}

/** Set the lesson's media; the previous uploaded file is deleted from storage. */
export async function PUT(req: Request, ctx: RouteContext<"/api/admin/lessons/[id]/media">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = mediaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Dữ liệu media không hợp lệ.");
  const { id } = await ctx.params;

  try {
    if (parsed.data.kind === "FILE") await setLessonMediaFile(id, parsed.data.key);
    else await setLessonMediaYouTube(id, parsed.data.url);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handle(err);
  }
}

/** Remove the lesson's media (and its uploaded file). */
export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/lessons/[id]/media">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  try {
    await clearLessonMedia((await ctx.params).id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handle(err);
  }
}
