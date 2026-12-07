import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { MailError } from "@/lib/mail";
import { deleteOtps, issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { MSG, registerSchema } from "@/lib/validation/auth";
import { OtpCode, User } from "@/models";

// Unverified sign-ups older than this no longer hold their email/username/phone.
const UNVERIFIED_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Create the account unverified and email a 6-digit code; the session starts
 * only after /api/auth/verify-email. Re-registering the same unverified email
 * replaces that pending sign-up.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`register:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!limit.ok) {
    return jsonError(429, MSG.tooManyRequests, undefined, {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { fullName, username, email, phone, password } = parsed.data;

  await connectDB();
  const clash = { $or: [{ email }, { username }, { phone }] };

  // Free values held by expired unverified sign-ups, and by a pending sign-up of this same email.
  const stale = await User.find({
    ...clash,
    emailVerified: false,
    $and: [{ $or: [{ email }, { createdAt: { $lt: new Date(Date.now() - UNVERIFIED_TTL_MS) } }] }],
  })
    .select("_id")
    .lean();
  if (stale.length) {
    const ids = stale.map((u) => u._id);
    await OtpCode.deleteMany({ userId: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }

  const taken = await User.find(clash).select("email username phone").lean();
  const fieldErrors: Record<string, string> = {};
  for (const u of taken) {
    if (u.email === email) fieldErrors.email = MSG.emailTaken;
    if (u.username === username) fieldErrors.username = MSG.usernameTaken;
    if (u.phone === phone) fieldErrors.phone = MSG.phoneTaken;
  }
  if (Object.keys(fieldErrors).length) return jsonError(409, Object.values(fieldErrors)[0], fieldErrors);

  let userId: string | null = null;
  try {
    const user = await User.create({
      fullName,
      username,
      email,
      phone,
      emailVerified: false,
      passwordHash: await hashPassword(password),
      role: "STUDENT",
      status: "ACTIVE",
    });
    userId = String(user._id);
    await issueOtp({ id: userId, email }, "VERIFY_EMAIL");
    return NextResponse.json({ needsVerification: true, email }, { status: 201 });
  } catch (err) {
    // Couldn't email the code: drop the pending account so the user can retry.
    if (userId) {
      await deleteOtps(userId);
      await User.deleteOne({ _id: userId });
    }
    if (err instanceof MailError) return jsonError(502, MSG.mailFailed);
    // Concurrent sign-ups with the same values hit the unique indexes.
    if ((err as { code?: number }).code === 11000) {
      const key = Object.keys((err as { keyPattern?: Record<string, unknown> }).keyPattern ?? { email: 1 })[0];
      const msg = key === "username" ? MSG.usernameTaken : key === "phone" ? MSG.phoneTaken : MSG.emailTaken;
      return jsonError(409, msg, { [key]: msg });
    }
    console.error("register failed", err);
    return jsonError(500, MSG.serverError);
  }
}
