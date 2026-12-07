import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, hashPassword, sha256, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { REFRESH_COOKIE } from "@/lib/jwt";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { PROFILE_MSG, passwordChangeSchema } from "@/lib/validation/profile";
import { Session, User } from "@/models";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`password:${user.id}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = passwordChangeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { currentPassword, newPassword } = parsed.data;

  await connectDB();
  const record = await User.findById(user.id).select("passwordHash").lean();
  if (!record || !(await verifyPassword(currentPassword, record.passwordHash))) {
    return jsonError(400, PROFILE_MSG.wrongPassword, { currentPassword: PROFILE_MSG.wrongPassword });
  }
  if (currentPassword === newPassword) {
    return jsonError(400, PROFILE_MSG.samePassword, { newPassword: PROFILE_MSG.samePassword });
  }

  await User.updateOne({ _id: user.id }, { $set: { passwordHash: await hashPassword(newPassword) } });

  // Sign out every other device; keep the session making this request.
  const currentRefresh = (await cookies()).get(REFRESH_COOKIE)?.value;
  await Session.deleteMany({
    userId: user.id,
    ...(currentRefresh ? { tokenHash: { $ne: sha256(currentRefresh) } } : {}),
  });

  return NextResponse.json({ message: PROFILE_MSG.updated });
}
