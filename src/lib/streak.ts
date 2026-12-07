// Daily streak. Calendar days are in Asia/Ho_Chi_Minh, formatted YYYY-MM-DD
// via Intl.DateTimeFormat with the en-CA locale.
import { connectDB } from "@/lib/db";
import { User } from "@/models";

const VN_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar date in Asia/Ho_Chi_Minh as YYYY-MM-DD. */
export function vnDate(at: Date = new Date()): string {
  return VN_DATE.format(at);
}

const DAY_MS = 86_400_000;
const toUtcDay = (ymd: string) => Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10));

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcDay(to) - toUtcDay(from)) / DAY_MS);
}

/** YYYY-MM-DD shifted by `days`. */
export function addDays(ymd: string, days: number): string {
  return new Date(toUtcDay(ymd) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Streak after activity on `today`: yesterday -> +1, today -> unchanged,
 * older or never -> restart at 1.
 */
export function nextStreak(lastActiveDate: string | null | undefined, streakCount: number, today: string): number {
  if (!lastActiveDate) return 1;
  const gap = daysBetween(lastActiveDate, today);
  if (gap === 0) return Math.max(1, streakCount);
  if (gap === 1) return streakCount + 1;
  return 1;
}

/** Streak to display: it lapses once a whole day passes without activity. */
export function currentStreak(lastActiveDate: string | null | undefined, streakCount: number, today: string): number {
  if (!lastActiveDate) return 0;
  const gap = daysBetween(lastActiveDate, today);
  return gap === 0 || gap === 1 ? streakCount : 0;
}

/** Record activity for today and update the user's streak. Called from addDailyStat. */
export async function touchActivity(userId: string) {
  await connectDB();
  const today = vnDate();
  // Optimistic update on lastActiveDate so concurrent calls can't double count.
  for (let attempt = 0; attempt < 2; attempt++) {
    const user = await User.findById(userId).select("lastActiveDate streakCount").lean();
    if (!user || user.lastActiveDate === today) return;
    const res = await User.updateOne(
      { _id: userId, lastActiveDate: user.lastActiveDate ?? null },
      { $set: { lastActiveDate: today, streakCount: nextStreak(user.lastActiveDate, user.streakCount ?? 0, today) } }
    );
    if (res.modifiedCount) return;
  }
}
