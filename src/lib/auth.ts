import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SEC,
  REFRESH_COOKIE,
  REFRESH_TTL_SEC,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type Role,
} from "@/lib/jwt";
import { classifyReuse } from "@/lib/refresh-reuse";
import { Session, User } from "@/models";

const BCRYPT_ROUNDS = 10;

// ---------- passwords ----------

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// ---------- cookies ----------

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

async function setAuthCookies(accessToken: string, refreshToken: string) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, cookieOptions(ACCESS_TTL_SEC));
  store.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_TTL_SEC));
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

// ---------- sessions ----------

/** Create a Session (hashed refresh token) and set both auth cookies. */
export async function startSession(userId: string, role: Role) {
  await connectDB();
  const refreshToken = await signRefreshToken(userId, randomUUID());
  await Session.create({
    userId,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_SEC * 1000),
  });
  const accessToken = await signAccessToken(userId, role);
  await setAuthCookies(accessToken, refreshToken);
}

export type RotateResult = "ok" | "race" | "fail";

/**
 * Rotate the refresh token from the cookie: the old Session is consumed and a
 * new one issued.
 * - "ok": new cookies were set.
 * - "race": the token was rotated moments ago by a parallel request, which
 *   sets the new cookies; nothing is revoked and cookies are left untouched.
 * - "fail": refresh is not allowed; cookies are cleared.
 */
export async function rotateSession(): Promise<RotateResult> {
  const store = await cookies();
  const token = store.get(REFRESH_COOKIE)?.value;
  const payload = await verifyRefreshToken(token);
  if (!token || !payload) {
    await clearAuthCookies();
    return "fail";
  }

  await connectDB();
  const tokenHash = sha256(token);
  const consumed = await Session.findOneAndUpdate(
    { tokenHash, rotated: { $ne: true }, expiresAt: { $gt: new Date() } },
    { $set: { rotated: true } }
  )
    .select("userId")
    .lean();

  if (!consumed || String(consumed.userId) !== payload.sub) {
    // A token that was already rotated is being replayed. Within the grace
    // window this is a parallel refresh racing the one that rotated it;
    // otherwise treat it as theft and revoke every session of that user.
    // A missing session just means it was revoked (logout, password change, lock).
    const tombstone = await Session.findOne({ tokenHash, rotated: true })
      .select("userId updatedAt")
      .lean();
    if (tombstone) {
      if (
        String(tombstone.userId) === payload.sub &&
        classifyReuse(tombstone.updatedAt) === "race"
      ) {
        return "race";
      }
      await Session.deleteMany({ userId: payload.sub });
    }
    await clearAuthCookies();
    return "fail";
  }

  const user = await User.findById(payload.sub).select("role status").lean();
  if (!user || user.status !== "ACTIVE") {
    await clearAuthCookies();
    return "fail";
  }

  await startSession(payload.sub, user.role);
  return "ok";
}

/** Delete the Session behind the current refresh cookie and clear cookies. */
export async function endSession() {
  const store = await cookies();
  const token = store.get(REFRESH_COOKIE)?.value;
  if (token) {
    await connectDB();
    await Session.deleteOne({ tokenHash: sha256(token) });
  }
  await clearAuthCookies();
}

// ---------- current user ----------

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  avatarUrl?: string | null;
};

/**
 * Read the access cookie, verify it and confirm the user is still ACTIVE.
 * LOCKED or missing users are treated as signed out. Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  // Token expiry checks and DB reads depend on the current time; keep them
  // out of (runtime) prerendering.
  await connection();
  const payload = await verifyAccessToken(store.get(ACCESS_COOKIE)?.value);
  if (!payload || !Types.ObjectId.isValid(payload.sub)) return null;

  await connectDB();
  const user = await User.findById(payload.sub)
    .select("email fullName role status avatarUrl")
    .lean();
  if (!user || user.status !== "ACTIVE") return null;

  return {
    id: String(user._id),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    avatarUrl: user.avatarUrl,
  };
});

/** Lock an account and revoke all of its sessions. */
export async function lockUser(userId: string) {
  await connectDB();
  await User.updateOne({ _id: userId }, { $set: { status: "LOCKED" } });
  await Session.deleteMany({ userId });
}
