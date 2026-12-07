import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { deleteObject, getReadUrl, headObject, publicUrlToKey } from "@/lib/storage";
import { MSG } from "@/lib/validation/auth";
import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  PROFILE_MSG,
  avatarKeySchema,
} from "@/lib/validation/profile";
import { User } from "@/models";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = avatarKeySchema.safeParse(await req.json().catch(() => null));
  // Keys are issued as avatars/<userId>/<uuid>.<ext>; only accept the caller's own.
  if (!parsed.success || !parsed.data.key.startsWith(`avatars/${user.id}/`) || parsed.data.key.includes("..")) {
    return jsonError(400, "Ảnh đại diện không hợp lệ.");
  }
  const { key } = parsed.data;

  try {
    const object = await headObject(key);
    if (
      !object ||
      object.size > AVATAR_MAX_BYTES ||
      !(AVATAR_TYPES as readonly string[]).includes(object.contentType ?? "")
    ) {
      return jsonError(400, "Ảnh đại diện không hợp lệ.");
    }

    await connectDB();
    const before = await User.findById(user.id).select("avatarUrl").lean();
    const avatarUrl = await getReadUrl(key);
    await User.updateOne({ _id: user.id }, { $set: { avatarUrl } });

    // Best-effort cleanup of the previous avatar file.
    const oldKey = publicUrlToKey(before?.avatarUrl);
    if (oldKey && oldKey !== key && oldKey.startsWith(`avatars/${user.id}/`)) {
      deleteObject(oldKey).catch((err) => console.warn("old avatar delete failed", err));
    }

    return NextResponse.json({ message: PROFILE_MSG.updated, avatarUrl });
  } catch (err) {
    console.error("avatar save failed", err);
    return jsonError(500, MSG.serverError);
  }
}
