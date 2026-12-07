import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import {
  AI_BUSY_MSG,
  AUDIO_TYPES,
  AiBusyError,
  DAILY_SUBMIT_LIMIT,
  getTopic,
  gradeSpeaking,
  MAX_AUDIO_BYTES,
} from "@/lib/speaking";
import { addDailyStat } from "@/lib/stats";
import { BundleError, completePart, requireOpenPart, type PartContext } from "@/lib/bundles";
import { MSG } from "@/lib/validation/auth";
import { Result } from "@/models";

export const maxDuration = 30;

const baseType = (type: string) => type.split(";")[0].trim().toLowerCase();

const submitSchema = z.object({
  topicId: z.string().refine(isValidObjectId, "Chủ đề không hợp lệ."),
  audio: z
    .instanceof(File, { error: "Thiếu file ghi âm." })
    .refine((f) => f.size >= 1024, "Bản ghi âm quá ngắn.")
    .refine((f) => f.size <= MAX_AUDIO_BYTES, "Bản ghi âm vượt quá 2MB.")
    .refine((f) => AUDIO_TYPES.includes(baseType(f.type)), "Định dạng âm thanh không được hỗ trợ."),
  /** Set when the recording is the Speaking part of a full test. */
  bundleAttemptId: z.string().refine(isValidObjectId).optional(),
});

/** Grade a recording with Gemini. The audio is only held in memory, never stored. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  // Reject oversized bodies before buffering them (multipart adds some overhead).
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_AUDIO_BYTES + 64 * 1024) return jsonError(413, "Bản ghi âm vượt quá 2MB.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "Dữ liệu gửi lên không hợp lệ.");
  }
  const parsed = submitSchema.safeParse({
    topicId: form.get("topicId"),
    audio: form.get("audio"),
    bundleAttemptId: form.get("bundleAttemptId") ?? undefined,
  });
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  const { topicId, audio, bundleAttemptId } = parsed.data;

  try {
    let bundle: PartContext | null = null;
    if (bundleAttemptId) {
      bundle = await requireOpenPart(user.id, bundleAttemptId, "SPEAKING");
      if (bundle.refId !== topicId) return jsonError(400, "Chủ đề không thuộc bài thi này.");
    }

    const topic = await getTopic(topicId);
    if (!topic) return jsonError(404, "Không tìm thấy chủ đề.");

    const limit = await rateLimit(`speaking:${user.id}`, DAILY_SUBMIT_LIMIT, 24 * 60 * 60 * 1000);
    if (!limit.ok) {
      return jsonError(
        429,
        `Bạn đã nộp ${DAILY_SUBMIT_LIMIT} bài nói hôm nay. Vui lòng quay lại vào ngày mai.`,
        undefined,
        { "Retry-After": String(limit.retryAfterSec) }
      );
    }

    let feedback;
    try {
      feedback = await gradeSpeaking(topic, Buffer.from(await audio.arrayBuffer()), baseType(audio.type));
    } catch (err) {
      if (err instanceof AiBusyError) return jsonError(503, AI_BUSY_MSG);
      throw err;
    }

    // `summary` gives text-only views (admin history) a readable line.
    const result = await Result.create({
      userId: user.id,
      kind: "SPEAKING",
      refId: topic.id,
      score: feedback.overall,
      feedback: { ...feedback, summary: feedback.comments.join(" ") },
    });
    await addDailyStat(user.id, "speakingCount");
    if (bundle) await completePart(user.id, bundle, String(result._id));

    return NextResponse.json({ feedback, remaining: limit.remaining });
  } catch (err) {
    if (err instanceof BundleError) return jsonError(err.status, err.message);
    console.error("speaking submit failed", err);
    return jsonError(500, MSG.serverError);
  }
}
