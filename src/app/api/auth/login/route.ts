import { NextResponse } from "next/server";
import { startSession, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, getClientIp, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { loginSchema, MSG } from "@/lib/validation/auth";
import { User } from "@/models";

// Compared against when the account is unknown so response time doesn't reveal it.
const DUMMY_HASH = "$2b$10$eGrZOviGcbbf413Hb1nZquPzQSLQUsLf.d3BVFhWf/p87n2FNEzhu";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const limit = await rateLimit(`login:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!limit.ok) {
    return jsonError(429, MSG.tooManyRequests, undefined, {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  const { identifier, password } = parsed.data;

  // Per-account limit too, so guessing one account's password from many IPs is throttled.
  const accountLimit = await rateLimit(`login-account:${identifier}`, 20, 15 * 60 * 1000);
  if (!accountLimit.ok) {
    return jsonError(429, MSG.tooManyRequests, undefined, {
      "Retry-After": String(accountLimit.retryAfterSec),
    });
  }

  await connectDB();
  const user = await User.findOne(identifier.includes("@") ? { email: identifier } : { username: identifier })
    .select("passwordHash status role fullName email emailVerified")
    .lean();

  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return jsonError(401, MSG.invalidCredentials);
  if (user.status !== "ACTIVE") return jsonError(403, MSG.locked);
  // Only revealed after a correct password, so it doesn't leak which accounts exist.
  if (user.emailVerified === false) {
    return NextResponse.json({ error: MSG.needsVerification, needsVerification: true, email: user.email }, { status: 403 });
  }

  await startSession(String(user._id), user.role);
  return NextResponse.json({
    user: { id: String(user._id), email: user.email, fullName: user.fullName, role: user.role },
  });
}
