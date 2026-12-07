import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { importBatch } from "@/lib/deck-terms";
import { FlashcardError } from "@/lib/flashcards";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { countUse, rateLimit } from "@/lib/ratelimit";
import { IMPORT_BATCH_SIZE, MAX_IMPORT_ROWS } from "@/lib/term-import";
import { MSG } from "@/lib/validation/auth";
import { importBatchSchema } from "@/lib/validation/flashcards";

export const maxDuration = 60;

const HOUR_MS = 60 * 60 * 1000;
const BATCHES_PER_IMPORT = Math.ceil(MAX_IMPORT_ROWS / IMPORT_BATCH_SIZE);

/**
 * Add one batch (≤ 50 rows) of an import. Limits are enforced here, not by the
 * client: at most 10 batches (500 rows) per importId, and 10 imports per hour.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/decks/[id]/terms/import">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = importBatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  const { importId, aiFill, rows } = parsed.data;

  const batch = await countUse(`terms-import-batch:${user.id}:${importId}`, BATCHES_PER_IMPORT, HOUR_MS);
  if (!batch.ok) return jsonError(400, `Mỗi lần nhập tối đa ${MAX_IMPORT_ROWS} dòng.`);
  // The first batch of a new import counts towards the hourly import limit.
  if (batch.remaining === BATCHES_PER_IMPORT - 1) {
    const imports = await rateLimit(`terms-import:${user.id}`, 10, HOUR_MS);
    if (!imports.ok) return jsonError(429, "Bạn đã nhập quá nhiều lần trong 1 giờ. Vui lòng thử lại sau.");
  }

  try {
    const results = await importBatch(user.id, (await ctx.params).id, importId, rows, aiFill);
    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof FlashcardError) return jsonError(err.status, err.message);
    console.error("term import failed", err);
    return jsonError(500, MSG.serverError);
  }
}
