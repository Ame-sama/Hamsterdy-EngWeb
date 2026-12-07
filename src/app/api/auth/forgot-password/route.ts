import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { emailOnlySchema, MSG } from "@/lib/validation/auth";
import { User } from "@/models";

/** Email a password-reset code. Always the same reply, so it doesn't reveal which emails exist. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`forgot:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests, undefined, { "Retry-After": String(limit.retryAfterSec) });

  const parsed = emailOnlySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { email } = parsed.data;

  const perEmail = await rateLimit(`forgot-email:${email}`, 5, 15 * 60 * 1000);
  if (!perEmail.ok) return jsonError(429, MSG.tooManyRequests);

  await connectDB();
  const user = await User.findOne({ email }).select("email").lean();
  if (user) {
    try {
      await issueOtp({ id: String(user._id), email: user.email }, "RESET_PASSWORD");
    } catch (err) {
      // Logged in sendOtpMail; the reply stays generic.
      console.error("forgot-password mail failed", (err as Error).message);
    }
  }
  return NextResponse.json({ message: MSG.codeSent });
}
