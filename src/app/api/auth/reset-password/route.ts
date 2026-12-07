import { NextResponse } from "next/server";
import { clearAuthCookies, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { consumeOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { MSG, resetPasswordSchema } from "@/lib/validation/auth";
import { Session, User } from "@/models";

/** Set a new password with the emailed code, then sign out every device. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`reset:${getClientIp(req)}`, 20, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests, undefined, { "Retry-After": String(limit.retryAfterSec) });

  const parsed = resetPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { email, code, password } = parsed.data;

  await connectDB();
  const user = await User.findOne({ email }).select("_id").lean();
  if (!user) return jsonError(400, MSG.invalidCode, { code: MSG.invalidCode });

  const result = await consumeOtp(String(user._id), "RESET_PASSWORD", code);
  if (result !== "ok") return jsonError(400, MSG.invalidCode, { code: MSG.invalidCode });

  // The code proves the email is theirs, so a pending sign-up also becomes verified.
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(password), emailVerified: true } });
  await Session.deleteMany({ userId: user._id });
  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
