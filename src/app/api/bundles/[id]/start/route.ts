import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { BundleError, startBundle } from "@/lib/bundles";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

/** Start a full 4-skill test, or resume the one in progress. */
export async function POST(req: Request, ctx: RouteContext<"/api/bundles/[id]/start">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`bundle-start:${user.id}`, 20, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  try {
    const attemptId = await startBundle(user.id, (await ctx.params).id);
    return NextResponse.json({ attemptId });
  } catch (err) {
    if (err instanceof BundleError) return jsonError(err.status, err.message);
    console.error("bundle start failed", err);
    return jsonError(500, MSG.serverError);
  }
}
