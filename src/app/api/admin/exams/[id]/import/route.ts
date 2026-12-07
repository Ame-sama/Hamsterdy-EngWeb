import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError } from "@/lib/admin-courses";
import { appendQuestions } from "@/lib/admin-exams";
import { CSV_MAX_BYTES, csvToQuestions } from "@/lib/exam-questions";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";

/**
 * Import questions from a CSV file (content,optionA..optionD,correct,explanation).
 * Valid rows are appended; invalid rows are returned with their line numbers.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/exams/[id]/import">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError(400, "Vui lòng chọn file CSV.");
  if (!file.name.toLowerCase().endsWith(".csv")) return jsonError(400, "File phải có đuôi .csv.");
  if (file.size > CSV_MAX_BYTES) return jsonError(400, "File CSV tối đa 2MB.");

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return jsonError(400, "File CSV phải được lưu bằng mã hóa UTF-8.");
  }

  const report = csvToQuestions(text);
  try {
    if (report.questions.length) await appendQuestions((await ctx.params).id, report.questions);
    return NextResponse.json({ imported: report.questions.length, total: report.total, errors: report.errors });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    console.error("csv import failed", err);
    return jsonError(500, MSG.serverError);
  }
}
