import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { consumeOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { MSG, verifyEmailSchema } from "@/lib/validation/auth";
import { User } from "@/models";

/** Confirm the sign-up code, mark the email verified and start the session. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`verify-email:${getClientIp(req)}`, 20, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests, undefined, { "Retry-After": String(limit.retryAfterSec) });

  const parsed = verifyEmailSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { email, code } = parsed.data;

  await connectDB();
  const user = await User.findOne({ email, emailVerified: false }).select("role status fullName email").lean();
  if (!user) return jsonError(400, MSG.invalidCode, { code: MSG.invalidCode });

  const result = await consumeOtp(String(user._id), "VERIFY_EMAIL", code);
  if (result !== "ok") return jsonError(400, MSG.invalidCode, { code: MSG.invalidCode });

  await User.updateOne({ _id: user._id }, { $set: { emailVerified: true } });
  if (user.status !== "ACTIVE") return jsonError(403, MSG.locked);
  await startSession(String(user._id), user.role);
  return NextResponse.json({
    user: { id: String(user._id), email: user.email, fullName: user.fullName, role: user.role },
  });
}
