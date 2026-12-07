import { describe, expect, it } from "vitest";
import { checkOtp, generateOtp, hashOtp, OTP_MAX_ATTEMPTS, resendWaitSec } from "@/lib/otp-core";

const ctx = { userId: "u1", purpose: "VERIFY_EMAIL", secret: "s".repeat(32) };
const record = (code: string, over: Partial<{ expiresAt: Date; attempts: number }> = {}) => ({
  codeHash: hashOtp(code, ctx.userId, ctx.purpose, ctx.secret),
  expiresAt: new Date(Date.now() + 60_000),
  attempts: 0,
  ...over,
});

describe("otp", () => {
  it("generates 6-digit codes", () => {
    for (let i = 0; i < 50; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it("accepts the right code and rejects a wrong one", () => {
    expect(checkOtp(record("123456"), "123456", ctx)).toBe("ok");
    expect(checkOtp(record("123456"), "654321", ctx)).toBe("invalid");
  });

  it("binds the hash to user and purpose", () => {
    expect(checkOtp(record("123456"), "123456", { ...ctx, purpose: "RESET_PASSWORD" })).toBe("invalid");
    expect(checkOtp(record("123456"), "123456", { ...ctx, userId: "u2" })).toBe("invalid");
  });

  it("rejects expired, over-attempted and already used (deleted) codes", () => {
    expect(checkOtp(record("123456", { expiresAt: new Date(Date.now() - 1) }), "123456", ctx)).toBe("expired");
    expect(checkOtp(record("123456", { attempts: OTP_MAX_ATTEMPTS }), "123456", ctx)).toBe("locked");
    expect(checkOtp(null, "123456", ctx)).toBe("missing");
  });

  it("enforces a 60 second resend cooldown", () => {
    const now = new Date();
    expect(resendWaitSec(null, now)).toBe(0);
    expect(resendWaitSec(new Date(now.getTime() - 10_000), now)).toBe(50);
    expect(resendWaitSec(new Date(now.getTime() - 61_000), now)).toBe(0);
  });
});
