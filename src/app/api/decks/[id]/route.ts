import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteDeck, FlashcardError, renameDeck } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";
import { deckNameSchema } from "@/lib/validation/flashcards";

function handleError(err: unknown, action: string) {
  if (err instanceof FlashcardError) return jsonError(err.status, err.message, { name: err.message });
  console.error(`${action} failed`, err);
  return jsonError(500, MSG.serverError);
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/decks/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = deckNameSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }

  try {
    await renameDeck(user.id, (await ctx.params).id, parsed.data.name);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, "rename deck");
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/decks/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  try {
    await deleteDeck(user.id, (await ctx.params).id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, "delete deck");
  }
}
