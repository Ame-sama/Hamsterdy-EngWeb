import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { addDailyStat, type DailyStatField } from "@/lib/stats";

const activitySchema = z.object({
  type: z.enum(["WATCH", "READ"]),
  minutes: z.number().int().min(1).max(1),
});

const FIELD_BY_TYPE: Record<z.infer<typeof activitySchema>["type"], DailyStatField> = {
  WATCH: "watchMin",
  READ: "readMin",
};

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Bạn chưa đăng nhập.");

  const parsed = activitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Dữ liệu không hợp lệ.");
  const { type, minutes } = parsed.data;

  // Clients report one minute per 60s of watching/reading; allow a little slack, no more.
  const limit = await rateLimit(`activity:${type}:${user.id}`, 2, 60 * 1000);
  if (!limit.ok) return jsonError(429, "Quá nhiều yêu cầu.");

  await addDailyStat(user.id, FIELD_BY_TYPE[type], minutes);
  return NextResponse.json({ ok: true });
}
