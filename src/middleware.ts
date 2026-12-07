// Runs on the Edge runtime: only verifies the access token's signature and
// expiry with jose. Never touches the database; role/status checks happen in
// route handlers and server components.
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyAccessToken } from "@/lib/jwt";

export async function middleware(req: NextRequest) {
  const access = await verifyAccessToken(req.cookies.get(ACCESS_COOKIE)?.value);
  if (access) return NextResponse.next();

  const next = req.nextUrl.pathname + req.nextUrl.search;
  const target = req.cookies.has(REFRESH_COOKIE)
    ? `/api/auth/refresh?next=${encodeURIComponent(next)}`
    : `/login?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(new URL(target, req.url));
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/entertainment/:path*",
    "/skills/:path*",
    "/goals/:path*",
    "/lessons/:path*",
    "/flashcards/:path*",
    "/exams/:path*",
    "/speaking/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/coming-soon/:path*",
  ],
};
