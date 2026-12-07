import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { DEFAULT_SCORING, loadScoringConfig, SCORING_SETTING_KEY } from "@/lib/scoring";
import { scoringConfigSchema } from "@/lib/validation/scoring";
import { Setting } from "@/models";

/** Tables in effect plus the defaults (for "reset"). */
export async function GET() {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const { config, source } = await loadScoringConfig();
  return NextResponse.json({ config, source, defaults: DEFAULT_SCORING });
}

/** Save edited tables to the Setting "scoring". */
export async function PUT(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = scoringConfigSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Bảng quy đổi không hợp lệ.");

  const value = { ...parsed.data, _note: DEFAULT_SCORING._note };
  await connectDB();
  await Setting.updateOne({ key: SCORING_SETTING_KEY }, { $set: { value } }, { upsert: true });
  return NextResponse.json({ ok: true });
}

/** Remove the Setting so the defaults from src/config/scoring.json apply again. */
export async function DELETE(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  await connectDB();
  await Setting.deleteOne({ key: SCORING_SETTING_KEY });
  return NextResponse.json({ ok: true });
}
