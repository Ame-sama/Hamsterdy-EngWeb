// One-time codes stored in MongoDB (sign-up email verification, password reset).
import { connectDB } from "@/lib/db";
import { sendOtpMail } from "@/lib/mail";
import { checkOtp, generateOtp, hashOtp, OTP_TTL_MS, resendWaitSec, type OtpCheck } from "@/lib/otp-core";
import { OtpCode } from "@/models";

export type OtpPurpose = "VERIFY_EMAIL" | "RESET_PASSWORD";

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set");
  return s;
}

/**
 * Create a new code (replacing any previous one for this purpose) and email it.
 * Returns the seconds to wait instead when the last code was sent under 60s ago.
 * Throws MailError when the email can't be sent (the new code is removed).
 */
export async function issueOtp(
  user: { id: string; email: string },
  purpose: OtpPurpose
): Promise<{ sent: true } | { sent: false; retryAfterSec: number }> {
  await connectDB();
  const existing = await OtpCode.findOne({ userId: user.id, purpose }).select("lastSentAt").lean();
  const wait = resendWaitSec(existing?.lastSentAt);
  if (wait > 0) return { sent: false, retryAfterSec: wait };

  const code = generateOtp();
  const now = new Date();
  await OtpCode.updateOne(
    { userId: user.id, purpose },
    {
      $set: {
        codeHash: hashOtp(code, user.id, purpose, secret()),
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        attempts: 0,
        lastSentAt: now,
      },
    },
    { upsert: true }
  );
  try {
    await sendOtpMail(user.email, code, purpose);
  } catch (err) {
    await OtpCode.deleteOne({ userId: user.id, purpose });
    throw err;
  }
  return { sent: true };
}

/** Check a code; a wrong code counts an attempt, a correct one is consumed. */
export async function consumeOtp(userId: string, purpose: OtpPurpose, code: string): Promise<OtpCheck> {
  await connectDB();
  const record = await OtpCode.findOne({ userId, purpose }).select("codeHash expiresAt attempts").lean();
  const result = checkOtp(record, code, { userId, purpose, secret: secret() });
  if (result === "ok") {
    // Delete atomically so two parallel requests can't both use the same code.
    const del = await OtpCode.deleteOne({ _id: record!._id, attempts: record!.attempts });
    return del.deletedCount ? "ok" : "invalid";
  }
  if (result === "invalid") await OtpCode.updateOne({ _id: record!._id }, { $inc: { attempts: 1 } });
  return result;
}

export async function deleteOtps(userId: string) {
  await connectDB();
  await OtpCode.deleteMany({ userId });
}
