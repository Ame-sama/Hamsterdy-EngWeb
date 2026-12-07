import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { BUNDLE_SKILLS } from "@/lib/bundle-scoring";
import { BundleError, startPart } from "@/lib/bundles";
import { ExamError } from "@/lib/exams";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

const bodySchema = z.object({ skill: z.enum(BUNDLE_SKILLS) });

/** Start (or continue) the next part of a full test; returns the page to open. */
export async function POST(req: Request, ctx: RouteContext<"/api/bundles/attempts/[attemptId]/parts">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Phần thi không hợp lệ.");

  try {
    const href = await startPart(user.id, (await ctx.params).attemptId, parsed.data.skill);
    return NextResponse.json({ href });
  } catch (err) {
    if (err instanceof BundleError || err instanceof ExamError) return jsonError(err.status, err.message);
    console.error("bundle part start failed", err);
    return jsonError(500, MSG.serverError);
  }
}
