import { connectDB } from "@/lib/db";
import { touchActivity, vnDate } from "@/lib/streak";
import type { ActivityKind } from "@/lib/goals";
import { DailyStat } from "@/models";

// Re-exported for existing callers.
export { vnDate };

export type DailyStatField =
  | "watchMin"
  | "readMin"
  | "reviewCount"
  | "examCount"
  | "speakingCount"
  | "writingCount"
  | "loginCount"
  | `items.${ActivityKind}`;

/**
 * Atomically add `amount` to today's counter for the user (upserting the day)
 * and update the streak. All learning activity goes through here.
 */
export async function addDailyStat(userId: string, field: DailyStatField, amount = 1) {
  await connectDB();
  const filter = { userId, date: vnDate() };
  const update = { $inc: { [field]: amount } };
  try {
    await DailyStat.updateOne(filter, update, { upsert: true });
  } catch (err) {
    // Concurrent first writes of the day can race on the unique (userId, date) index.
    if ((err as { code?: number }).code !== 11000) throw err;
    await DailyStat.updateOne(filter, update);
  }
  await touchActivity(userId);
}
