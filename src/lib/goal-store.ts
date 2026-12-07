// Weekly goals in MongoDB: load a week with progress, save plans/day edits,
// and count heartbeat minutes. Callers have checked the signed-in user.
import { Types } from "mongoose";
import { State } from "ts-fsrs";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import {
  addDays,
  computeProgress,
  dayPercent,
  EMPTY_STATS,
  emptyWeek,
  MAX_MINUTES_PER_DAY,
  mondayOf,
  PING_MINUTES,
  planFor,
  resolveDayGoals,
  todayVN,
  weekDates,
  weekdayKey,
  type ActivityKind,
  type DayStats,
  type GoalItem,
  type GoalOverrideLike,
  type GoalPlanLike,
  type ItemProgress,
  type WeekDays,
  type Weekday,
} from "@/lib/goals";
import type { PlanInput } from "@/lib/validation/goals";
import { DailyStat, GoalOverride, GoalPlan, ReviewLog } from "@/models";

export class GoalError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export type GoalDayView = {
  date: string;
  weekday: Weekday;
  source: "OVERRIDE" | "PLAN" | "NONE";
  off: boolean;
  items: ItemProgress[];
  percent: number | null;
  editable: boolean;
  isToday: boolean;
};

export type GoalWeekView = {
  week: string;
  today: string;
  days: GoalDayView[];
  /** Weekly template in effect for this week (to prefill the plan editor). */
  plan: WeekDays;
  planFrom: string | null;
};

const vnStart = (date: string) => new Date(`${date}T00:00:00+07:00`);
const cleanItems = (items: { kind: string; unit: string; target: number }[] | undefined): GoalItem[] =>
  (items ?? []).map((i) => ({ kind: i.kind, unit: i.unit, target: i.target }) as GoalItem);

async function loadPlans(userId: string): Promise<GoalPlanLike[]> {
  const docs = await GoalPlan.find({ userId }).select("effectiveFrom days").lean();
  return docs.map((d) => {
    const days = emptyWeek();
    for (const k of Object.keys(days) as Weekday[]) days[k] = cleanItems(d.days?.[k]);
    return { effectiveFrom: d.effectiveFrom, days };
  });
}

async function loadOverrides(userId: string, from: string, to: string): Promise<GoalOverrideLike[]> {
  const docs = await GoalOverride.find({ userId, date: { $gte: from, $lte: to } }).select("date items off").lean();
  return docs.map((d) => ({ date: d.date, items: cleanItems(d.items), off: d.off ?? false }));
}

/**
 * Per-day counters for the dates (inclusive range) from DailyStat, plus new
 * words: cards reviewed for the first time (not cards created or imported).
 */
async function loadStats(userId: string, from: string, to: string): Promise<Map<string, DayStats>> {
  const [stats, firstReviews] = await Promise.all([
    DailyStat.find({ userId, date: { $gte: from, $lte: to } })
      .select("date minutes items reviewCount examCount speakingCount writingCount")
      .lean(),
    ReviewLog.aggregate<{ _id: string; n: number }>([
      {
        $match: {
          userId: new Types.ObjectId(userId),
          reviewedAt: { $gte: vnStart(from), $lt: vnStart(addDays(to, 1)) },
          stateBefore: State.New,
        },
      },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$reviewedAt", timezone: "Asia/Ho_Chi_Minh" } }, n: { $sum: 1 } } },
    ]),
  ]);
  const out = new Map<string, DayStats>();
  for (const s of stats) {
    out.set(s.date, {
      minutes: (s.minutes ?? {}) as DayStats["minutes"],
      items: (s.items ?? {}) as DayStats["items"],
      reviewCount: s.reviewCount ?? 0,
      examCount: s.examCount ?? 0,
      speakingCount: s.speakingCount ?? 0,
      writingCount: s.writingCount ?? 0,
      newWords: 0,
    });
  }
  for (const c of firstReviews) out.set(c._id, { ...(out.get(c._id) ?? EMPTY_STATS), newWords: c.n });
  return out;
}

function dayView(plans: GoalPlanLike[], overrides: GoalOverrideLike[], stats: Map<string, DayStats>, date: string, today: string): GoalDayView {
  const r = resolveDayGoals(plans, overrides, date);
  const items = computeProgress(r.items, stats.get(date) ?? EMPTY_STATS);
  return {
    date,
    weekday: weekdayKey(date),
    source: r.source,
    off: r.off,
    items,
    percent: dayPercent(items),
    editable: date >= today,
    isToday: date === today,
  };
}

export async function getGoalWeek(userId: string, anyDate?: string): Promise<GoalWeekView> {
  await connection();
  await connectDB();
  const today = todayVN();
  const week = mondayOf(anyDate ?? today);
  const dates = weekDates(week);
  const sunday = dates[6];
  const [plans, overrides, stats] = await Promise.all([loadPlans(userId), loadOverrides(userId, week, sunday), loadStats(userId, week, sunday)]);
  const plan = planFor(plans, sunday);
  return {
    week,
    today,
    days: dates.map((d) => dayView(plans, overrides, stats, d, today)),
    plan: plan?.days ?? emptyWeek(),
    planFrom: plan?.effectiveFrom ?? null,
  };
}

export async function getTodayGoals(userId: string): Promise<GoalDayView> {
  await connection();
  await connectDB();
  const today = todayVN();
  const [plans, overrides, stats] = await Promise.all([loadPlans(userId), loadOverrides(userId, today, today), loadStats(userId, today, today)]);
  return dayView(plans, overrides, stats, today, today);
}

/**
 * Save the weekly template from a Monday onward (this week or later). Later
 * plans are replaced. When it starts this week, days already past keep the
 * goals they had (frozen as day overrides) so history doesn't change.
 */
export async function saveGoalPlan(userId: string, input: PlanInput) {
  await connectDB();
  const today = todayVN();
  const thisWeek = mondayOf(today);
  if (input.effectiveFrom < thisWeek) throw new GoalError(400, "Chỉ áp dụng lịch mẫu từ tuần này trở đi.");

  if (input.effectiveFrom === thisWeek) {
    const [plans, overrides] = await Promise.all([loadPlans(userId), loadOverrides(userId, thisWeek, today)]);
    const frozen = weekDates(thisWeek)
      .filter((d) => d < today && !overrides.some((o) => o.date === d))
      .map((d) => ({ date: d, items: resolveDayGoals(plans, overrides, d).items }));
    if (frozen.length) {
      await GoalOverride.bulkWrite(
        frozen.map((f) => ({
          updateOne: { filter: { userId, date: f.date }, update: { $setOnInsert: { items: f.items } }, upsert: true },
        }))
      );
    }
  }

  await GoalPlan.deleteMany({ userId, effectiveFrom: { $gt: input.effectiveFrom } });
  await GoalPlan.updateOne({ userId, effectiveFrom: input.effectiveFrom }, { $set: { days: input.days } }, { upsert: true, runValidators: true });
  if (input.clearOverridesFrom) {
    const from = input.effectiveFrom > today ? input.effectiveFrom : today;
    await GoalOverride.deleteMany({ userId, date: { $gte: from } });
  }
}

function assertEditable(date: string) {
  if (date < todayVN()) throw new GoalError(400, "Không thể sửa mục tiêu của ngày đã qua.");
}

export async function saveGoalDay(userId: string, date: string, items: GoalItem[], off: boolean) {
  assertEditable(date);
  await connectDB();
  await GoalOverride.updateOne(
    { userId, date },
    off ? { $set: { items: [], off: true } } : { $set: { items }, $unset: { off: 1 } },
    { upsert: true, runValidators: true }
  );
}

/** Drop a day's own edits so it follows the weekly plan again. */
export async function clearGoalDay(userId: string, date: string) {
  assertEditable(date);
  await connectDB();
  await GoalOverride.deleteOne({ userId, date });
}

/** Credit half a minute of activity today, capped per activity per day. Returns the new total, or null at the cap. */
export async function recordPing(userId: string, kind: ActivityKind): Promise<number | null> {
  await connectDB();
  const date = todayVN();
  const field = `minutes.${kind}`;
  // Make sure today's row exists, then increment only while under the cap.
  await DailyStat.updateOne({ userId, date }, { $setOnInsert: { userId, date } }, { upsert: true }).catch((err) => {
    if ((err as { code?: number }).code !== 11000) throw err;
  });
  const doc = await DailyStat.findOneAndUpdate(
    { userId, date, $or: [{ [field]: { $exists: false } }, { [field]: { $lt: MAX_MINUTES_PER_DAY } }] },
    { $inc: { [field]: PING_MINUTES } },
    { returnDocument: "after" }
  )
    .select("minutes")
    .lean();
  return doc ? ((doc.minutes as Record<string, number> | undefined)?.[kind] ?? 0) : null;
}

/** Today's "Từ vựng mới" target (0 if none), so the new-card limit never blocks the goal. */
export async function newWordsTargetToday(userId: string): Promise<number> {
  await connectDB();
  const today = todayVN();
  const [plans, overrides] = await Promise.all([loadPlans(userId), loadOverrides(userId, today, today)]);
  const items = resolveDayGoals(plans, overrides, today).items;
  return Math.max(0, ...items.filter((i) => i.kind === "NEW_WORDS").map((i) => i.target));
}
