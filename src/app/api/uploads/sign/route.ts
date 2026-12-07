import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { createUploadUrl, type UploadFolder } from "@/lib/storage";
import { AVATAR_MAX_BYTES, MEDIA_MAX_BYTES, uploadSignSchema } from "@/lib/validation/profile";
import { MSG } from "@/lib/validation/auth";

const KIND_CONFIG = {
  avatar: { folder: "avatars", maxBytes: AVATAR_MAX_BYTES, adminOnly: false },
  video: { folder: "videos", maxBytes: MEDIA_MAX_BYTES, adminOnly: true },
  audio: { folder: "audio", maxBytes: MEDIA_MAX_BYTES, adminOnly: true },
} as const satisfies Record<string, { folder: UploadFolder; maxBytes: number; adminOnly: boolean }>;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = uploadSignSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { kind, contentType, size } = parsed.data;
  const config = KIND_CONFIG[kind];
  if (config.adminOnly && user.role !== "ADMIN") {
    return jsonError(403, "Bạn không có quyền tải lên loại file này.");
  }

  const limit = await rateLimit(`upload:${user.id}`, 30, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  try {
    const signed = await createUploadUrl({
      folder: config.folder,
      ownerId: user.id,
      contentType,
      size,
      maxBytes: config.maxBytes,
    });
    return NextResponse.json(signed);
  } catch (err) {
    console.error("upload sign failed", err);
    return jsonError(500, MSG.serverError);
  }
}
