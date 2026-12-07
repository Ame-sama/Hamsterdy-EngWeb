// Pure one-time-code helpers (no DB): generation, hashing and checking.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Keyed hash bound to the user and purpose, so a leaked hash can't be reused elsewhere. */
export function hashOtp(code: string, userId: string, purpose: string, secret: string): string {
  return createHmac("sha256", secret).update(`${userId}:${purpose}:${code}`).digest("hex");
}

export type OtpRecord = { codeHash: string; expiresAt: Date; attempts: number };
export type OtpCheck = "ok" | "missing" | "expired" | "locked" | "invalid";

/** Decide whether `code` matches the stored record (the caller deletes it on "ok"). */
export function checkOtp(
  record: OtpRecord | null,
  code: string,
  ctx: { userId: string; purpose: string; secret: string; now?: Date }
): OtpCheck {
  if (!record) return "missing";
  if (record.expiresAt.getTime() <= (ctx.now ?? new Date()).getTime()) return "expired";
  if (record.attempts >= OTP_MAX_ATTEMPTS) return "locked";
  const expected = Buffer.from(record.codeHash, "hex");
  const actual = Buffer.from(hashOtp(code, ctx.userId, ctx.purpose, ctx.secret), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? "ok" : "invalid";
}

/** Seconds left before another code may be sent (0 = can send now). */
export function resendWaitSec(lastSentAt: Date | null | undefined, now = new Date()): number {
  if (!lastSentAt) return 0;
  return Math.max(0, Math.ceil((lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS - now.getTime()) / 1000));
}
