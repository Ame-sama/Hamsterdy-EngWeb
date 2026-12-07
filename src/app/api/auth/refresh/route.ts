import { NextResponse, type NextRequest } from "next/server";
import { rotateSession } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin, jsonError, safeNext } from "@/lib/http";

// Used by client code when an API call returns 401.
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const result = await rotateSession();
  if (result === "fail") return jsonError(401, "Phiên đăng nhập đã hết hạn.");
  // On "race" a parallel response carries the new cookies; the client retries.
  return NextResponse.json({ ok: true });
}

// Used by middleware: rotate tokens, then send the user back to `next`.
// On "race" the parallel response sets the new cookies, so just redirect.
export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const result = await rotateSession();
  const target = result === "fail" ? `/login?next=${encodeURIComponent(next)}` : next;
  return NextResponse.redirect(new URL(target, req.url));
}
