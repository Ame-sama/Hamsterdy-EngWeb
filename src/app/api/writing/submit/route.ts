import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { BundleError, completePart, requireOpenPart, type PartContext } from "@/lib/bundles";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { AI_BUSY_MSG } from "@/lib/speaking";
import { MSG } from "@/lib/validation/auth";
import { AiBusyError, DAILY_WRITING_LIMIT, getWritingPrompt, gradeWriting, saveWritingResult } from "@/lib/writing";
import { countWords, minAcceptedWords, WRITING_TEXT_MAX } from "@/lib/writing-shared";

export const maxDuration = 40;

const submitSchema = z.object({
  promptId: z.string().refine(isValidObjectId, "Đề bài không hợp lệ."),
  text: z.string().trim().min(1, "Bạn chưa viết gì.").max(WRITING_TEXT_MAX, "Bài viết quá dài."),
  /** Set when the text is the Writing part of a full test. */
  bundleAttemptId: z.string().refine(isValidObjectId).optional(),
});

/** Grade a text with Gemini, store a WRITING result and update stats/streak. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = submitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  const { promptId, text, bundleAttemptId } = parsed.data;

  try {
    let bundle: PartContext | null = null;
    if (bundleAttemptId) {
      bundle = await requireOpenPart(user.id, bundleAttemptId, "WRITING");
      if (bundle.refId !== promptId) return jsonError(400, "Đề bài không thuộc bài thi này.");
    }

    const prompt = await getWritingPrompt(promptId);
    if (!prompt) return jsonError(404, "Không tìm thấy đề bài.");

    const words = countWords(text);
    const minWords = minAcceptedWords(prompt.minWords);
    // In a full test the part is submitted whatever its length (time is up).
    if (!bundle && words < minWords) {
      return jsonError(400, `Bài viết quá ngắn: cần ít nhất ${minWords} từ để chấm (hiện có ${words}).`);
    }

    const limit = await rateLimit(`writing:${user.id}`, DAILY_WRITING_LIMIT, 24 * 60 * 60 * 1000);
    if (!limit.ok) {
      return jsonError(429, `Bạn đã nộp ${DAILY_WRITING_LIMIT} bài viết hôm nay. Vui lòng quay lại vào ngày mai.`, undefined, {
        "Retry-After": String(limit.retryAfterSec),
      });
    }

    let feedback;
    try {
      feedback = await gradeWriting(prompt, text);
    } catch (err) {
      if (err instanceof AiBusyError) return jsonError(503, AI_BUSY_MSG);
      throw err;
    }

    const resultId = await saveWritingResult(user.id, prompt, text, feedback);
    if (bundle) await completePart(user.id, bundle, resultId);
    return NextResponse.json({ feedback, resultId, remaining: limit.remaining });
  } catch (err) {
    if (err instanceof BundleError) return jsonError(err.status, err.message);
    console.error("writing submit failed", err);
    return jsonError(500, MSG.serverError);
  }
}
