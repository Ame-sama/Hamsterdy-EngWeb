import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createCard, FlashcardError } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { MSG } from "@/lib/validation/auth";
import { createCardSchema } from "@/lib/validation/flashcards";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const limit = await rateLimit(`cards:${user.id}`, 120, 60 * 1000);
  if (!limit.ok) return jsonError(429, MSG.tooManyRequests);

  const parsed = createCardSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }

  try {
    const card = await createCard(user.id, parsed.data);
    return NextResponse.json({ card }, { status: 201 });
  } catch (err) {
    if (err instanceof FlashcardError) return jsonError(err.status, err.message);
    console.error("create card failed", err);
    return jsonError(500, MSG.serverError);
  }
}
