import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { BundleError, saveDraft } from "@/lib/bundles";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { WRITING_TEXT_MAX } from "@/lib/writing-shared";

const bodySchema = z.object({ text: z.string().max(WRITING_TEXT_MAX) });

/** Autosave the Writing part draft so a reload doesn't lose text. */
export async function PUT(req: Request, ctx: RouteContext<"/api/bundles/attempts/[attemptId]/draft">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`bundle-draft:${user.id}`, 30, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Bài viết quá dài.");

  try {
    await saveDraft(user.id, (await ctx.params).attemptId, parsed.data.text);
    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    if (err instanceof BundleError) return jsonError(err.status, err.message);
    console.error("bundle draft save failed", err);
    return jsonError(500, MSG.serverError);
  }
}
