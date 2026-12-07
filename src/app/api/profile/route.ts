import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { PROFILE_MSG, profileSchema } from "@/lib/validation/profile";
import { User } from "@/models";

export async function PATCH(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { fullName, level, focusSkill } = parsed.data;

  // Empty strings mean "not set", so those fields are removed.
  const $set: Record<string, string> = { fullName };
  const $unset: Record<string, 1> = {};
  if (level) $set.level = level;
  else $unset.level = 1;
  if (focusSkill) $set.focusSkill = focusSkill;
  else $unset.focusSkill = 1;

  await connectDB();
  await User.updateOne({ _id: user.id }, { $set, $unset });

  return NextResponse.json({ message: PROFILE_MSG.updated });
}
