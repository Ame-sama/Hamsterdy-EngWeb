import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonError(
  status: number,
  error: string,
  fieldErrors?: Record<string, string>,
  headers?: HeadersInit
) {
  return NextResponse.json({ error, ...(fieldErrors ? { fieldErrors } : {}) }, { status, headers });
}

/** First message per field, for showing next to form inputs. */
export function zodFieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const field = String(issue.path[0] ?? "form");
    out[field] ??= issue.message;
  }
  return out;
}

/** CSRF guard: the Origin header must match the host serving the request. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function forbiddenOrigin() {
  return jsonError(403, "Yêu cầu không hợp lệ.");
}

/**
 * Client IP for rate limiting. x-real-ip is set by the platform proxy; the
 * left-most x-forwarded-for entry is client-controlled, so fall back to the
 * right-most one (appended by the nearest proxy) to stop header spoofing.
 */
export function getClientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = req.headers.get("x-forwarded-for");
  const last = fwd?.split(",").pop()?.trim();
  return last || "unknown";
}

/** Only allow same-site relative redirect targets. */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
