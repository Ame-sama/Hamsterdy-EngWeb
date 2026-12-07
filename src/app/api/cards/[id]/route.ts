import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteCard, FlashcardError, moveCard } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";
import { moveCardSchema } from "@/lib/validation/flashcards";

function handleError(err: unknown, action: string) {
  if (err instanceof FlashcardError) return jsonError(err.status, err.message);
  console.error(`${action} failed`, err);
  return jsonError(500, MSG.serverError);
}

/** Move the card to another deck. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/cards/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = moveCardSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Deck không hợp lệ.");

  try {
    await moveCard(user.id, (await ctx.params).id, parsed.data.deckId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, "move card");
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/cards/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  try {
    await deleteCard(user.id, (await ctx.params).id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, "delete card");
  }
}
