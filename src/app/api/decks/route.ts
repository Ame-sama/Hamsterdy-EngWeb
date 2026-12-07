import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDeck, FlashcardError, listDecks } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { MSG } from "@/lib/validation/auth";
import { deckNameSchema } from "@/lib/validation/flashcards";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");
  return NextResponse.json({ decks: await listDecks(user.id) });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = deckNameSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }

  try {
    const deck = await createDeck(user.id, parsed.data.name);
    return NextResponse.json({ deck }, { status: 201 });
  } catch (err) {
    if (err instanceof FlashcardError) return jsonError(err.status, err.message, { name: err.message });
    console.error("create deck failed", err);
    return jsonError(500, MSG.serverError);
  }
}
