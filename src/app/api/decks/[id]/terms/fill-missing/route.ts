import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fillMissing } from "@/lib/deck-terms";
import { FlashcardError } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";

export const maxDuration = 60;

/** Fill up to 30 cards of the deck that still have no Vietnamese meaning. */
export async function POST(req: Request, ctx: RouteContext<"/api/decks/[id]/terms/fill-missing">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`terms-fill:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  try {
    return NextResponse.json(await fillMissing(user.id, (await ctx.params).id));
  } catch (err) {
    if (err instanceof FlashcardError) return jsonError(err.status, err.message);
    console.error("fill missing failed", err);
    return jsonError(500, MSG.serverError);
  }
}
