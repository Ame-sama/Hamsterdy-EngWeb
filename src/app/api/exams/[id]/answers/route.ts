import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ExamError, saveAnswers } from "@/lib/exams";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

const answersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().refine((v) => isValidObjectId(v)),
        chosenIndex: z.number().int().min(0).max(3),
      })
    )
    .max(500),
});

/** Save draft answers onto the in-progress attempt (autosave). */
export async function PUT(req: Request, ctx: RouteContext<"/api/exams/[id]/answers">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`exam-save:${user.id}`, 30, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = answersSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Dữ liệu không hợp lệ.");

  try {
    await saveAnswers(user.id, (await ctx.params).id, parsed.data.answers);
    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    if (err instanceof ExamError) return jsonError(err.status, err.message);
    console.error("save answers failed", err);
    return jsonError(500, MSG.serverError);
  }
}
