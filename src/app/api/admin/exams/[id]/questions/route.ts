import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError } from "@/lib/admin-courses";
import { replaceQuestions } from "@/lib/admin-exams";
import { questionsSchema } from "@/lib/exam-questions";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

const bodySchema = z.object({ questions: questionsSchema });

/** Replace all questions; array order becomes question order. */
export async function PUT(req: Request, ctx: RouteContext<"/api/admin/exams/[id]/questions">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const index = issue.path[1];
    const where = typeof index === "number" ? `Câu ${index + 1}: ` : "";
    return jsonError(400, `${where}${issue.message}`);
  }
  try {
    await replaceQuestions((await ctx.params).id, parsed.data.questions);
    return NextResponse.json({ ok: true, count: parsed.data.questions.length });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    console.error("replace questions failed", err);
    return jsonError(500, MSG.serverError);
  }
}
