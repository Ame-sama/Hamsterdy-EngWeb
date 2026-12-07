// Edge-safe JWT helpers (jose only, no Node or database imports) so this
// module can be shared by middleware and server code.
import { SignJWT, jwtVerify } from "jose";

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";
export const ACCESS_TTL_SEC = 15 * 60;
export const REFRESH_TTL_SEC = 7 * 24 * 60 * 60;

const ISSUER = "engweb";

export type Role = "STUDENT" | "ADMIN";
export type AccessPayload = { sub: string; role: Role; typ: "access" };
export type RefreshPayload = { sub: string; typ: "refresh"; jti: string };

let cachedKey: Uint8Array | null = null;

function getKey(): Uint8Array {
  if (cachedKey) return cachedKey;
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long");
  }
  cachedKey = new TextEncoder().encode(secret);
  return cachedKey;
}

export function signAccessToken(userId: string, role: Role): Promise<string> {
  return new SignJWT({ role, typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(getKey());
}

export function signRefreshToken(userId: string, jti: string): Promise<string> {
  return new SignJWT({ typ: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setJti(jti)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_SEC}s`)
    .sign(getKey());
}

/** Verify signature and expiry; returns null for any invalid token. */
export async function verifyAccessToken(token: string | undefined): Promise<AccessPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(), { issuer: ISSUER, algorithms: ["HS256"] });
    if (payload.typ !== "access" || typeof payload.sub !== "string") return null;
    if (payload.role !== "STUDENT" && payload.role !== "ADMIN") return null;
    return { sub: payload.sub, role: payload.role, typ: "access" };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token: string | undefined): Promise<RefreshPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(), { issuer: ISSUER, algorithms: ["HS256"] });
    if (payload.typ !== "refresh" || typeof payload.sub !== "string" || typeof payload.jti !== "string") {
      return null;
    }
    return { sub: payload.sub, typ: "refresh", jti: payload.jti };
  } catch {
    return null;
  }
}
