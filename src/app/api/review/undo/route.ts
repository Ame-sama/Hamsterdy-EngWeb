import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { ReviewError, undoLastReview } from "@/lib/review";
import { MSG } from "@/lib/validation/auth";

/** Undo the learner's latest review (within 2 minutes, if the card wasn't reviewed again). */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`review-undo:${user.id}`, 30, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  try {
    return NextResponse.json(await undoLastReview(user.id));
  } catch (err) {
    if (err instanceof ReviewError) return jsonError(err.status, err.message);
    console.error("review undo failed", err);
    return jsonError(500, MSG.serverError);
  }
}
