import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { previewTerm } from "@/lib/deck-terms";
import { FlashcardError } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { termPreviewSchema } from "@/lib/validation/flashcards";

/** Suggested card fields for a typed word or phrase; creates nothing. */
export async function POST(req: Request, ctx: RouteContext<"/api/decks/[id]/terms/preview">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`terms-preview:${user.id}`, 60, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = termPreviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Từ không hợp lệ.");

  try {
    return NextResponse.json(await previewTerm(user.id, (await ctx.params).id, parsed.data.term));
  } catch (err) {
    if (err instanceof FlashcardError) return jsonError(err.status, err.message);
    console.error("term preview failed", err);
    return jsonError(500, MSG.serverError);
  }
}
