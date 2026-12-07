import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { MailError } from "@/lib/mail";
import { issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { emailOnlySchema, MSG } from "@/lib/validation/auth";
import { User } from "@/models";

/** Send a new sign-up code. Same reply whether or not the email is pending, so it reveals nothing. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`otp-resend:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests, undefined, { "Retry-After": String(limit.retryAfterSec) });

  const parsed = emailOnlySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { email } = parsed.data;

  const perEmail = await rateLimit(`otp-resend-email:${email}`, 5, 15 * 60 * 1000);
  if (!perEmail.ok) return jsonError(429, MSG.tooManyRequests);

  await connectDB();
  const user = await User.findOne({ email, emailVerified: false }).select("email").lean();
  if (user) {
    try {
      // Within the 60s cooldown nothing is sent; the client shows its own countdown.
      await issueOtp({ id: String(user._id), email: user.email }, "VERIFY_EMAIL");
    } catch (err) {
      if (err instanceof MailError) return jsonError(502, MSG.mailFailed);
      throw err;
    }
  }
  return NextResponse.json({ message: MSG.codeSent });
}
