import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin";
import { AdminInputError, replaceLessonCues } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import {
  buildCuesFromParagraphs,
  buildCuesFromSrt,
  SRT_MAX_BYTES,
  TEXT_MAX_CHARS,
  type CueBuild,
} from "@/lib/lesson-cues";
import { MSG } from "@/lib/validation/auth";

const textSchema = z.object({
  en: z.string().min(1).max(TEXT_MAX_CHARS),
  vi: z.string().max(TEXT_MAX_CHARS).optional(),
});

/** Read an uploaded .srt file after checking name, size and encoding. */
async function readSrt(value: FormDataEntryValue | null, label: string, required: boolean): Promise<string | undefined> {
  if (value === null || (value instanceof File && value.size === 0 && !required)) {
    if (required) throw new AdminInputError(400, `Thiếu file SRT ${label}.`);
    return undefined;
  }
  if (!(value instanceof File)) throw new AdminInputError(400, `File SRT ${label} không hợp lệ.`);
  if (!value.name.toLowerCase().endsWith(".srt")) throw new AdminInputError(400, `File ${label} phải có đuôi .srt.`);
  if (value.size > SRT_MAX_BYTES) throw new AdminInputError(400, `File SRT ${label} tối đa 2MB.`);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(await value.arrayBuffer());
  } catch {
    throw new AdminInputError(400, `File SRT ${label} phải được lưu bằng mã hóa UTF-8.`);
  }
}

/**
 * Replace the lesson's cues with one $set. Accepts either multipart form data
 * with `en` (+ optional `vi`) .srt files, or JSON { en, vi } paragraph text.
 */
export async function PUT(req: Request, ctx: RouteContext<"/api/admin/lessons/[id]/cues">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  try {
    let build: CueBuild;
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await req.formData().catch(() => null);
      if (!form) throw new AdminInputError(400, "Dữ liệu tải lên không hợp lệ.");
      const en = await readSrt(form.get("en"), "tiếng Anh", true);
      const vi = await readSrt(form.get("vi"), "tiếng Việt", false);
      build = buildCuesFromSrt(en!, vi);
    } else {
      const parsed = textSchema.safeParse(await req.json().catch(() => null));
      if (!parsed.success) {
        throw new AdminInputError(400, `Văn bản tiếng Anh là bắt buộc; mỗi ô tối đa ${TEXT_MAX_CHARS.toLocaleString("vi-VN")} ký tự.`);
      }
      build = buildCuesFromParagraphs(parsed.data.en, parsed.data.vi);
    }

    await replaceLessonCues((await ctx.params).id, build.cues);
    return NextResponse.json({
      cueCount: build.cues.length,
      enCount: build.enCount,
      viCount: build.viCount,
      mismatch: build.mismatch,
    });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    console.error("replace cues failed", err);
    return jsonError(500, MSG.serverError);
  }
}
