import { isValidObjectId } from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDeck } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { applyReview, loadQueue, ReviewError } from "@/lib/review";
import { GRADES } from "@/lib/srs";
import { MSG } from "@/lib/validation/auth";

/** A session of cards to review for one deck, each with the next interval for every grade. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const deckId = req.nextUrl.searchParams.get("deckId") ?? "";
  if (!isValidObjectId(deckId)) return jsonError(400, "Deck không hợp lệ.");
  const deck = await getDeck(user.id, deckId);
  if (!deck) return jsonError(404, "Không tìm thấy deck.");

  try {
    const queue = await loadQueue(user.id, deck.id);
    return NextResponse.json({ deck: { id: deck.id, name: deck.name }, ...queue });
  } catch (err) {
    console.error("review queue failed", err);
    return jsonError(500, MSG.serverError);
  }
}

const reviewSchema = z.object({
  cardId: z.string().refine((v) => isValidObjectId(v)),
  grade: z.enum(GRADES as [string, ...string[]]),
});

/** Record one review result (Again / Hard / Good / Easy). */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`review:${user.id}`, 120, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Dữ liệu không hợp lệ.");

  try {
    const result = await applyReview(user.id, parsed.data.cardId, parsed.data.grade as (typeof GRADES)[number]);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ReviewError) return jsonError(err.status, err.message);
    console.error("review failed", err);
    return jsonError(500, MSG.serverError);
  }
}
