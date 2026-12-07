import { describe, expect, it } from "vitest";
import {
  computeProgress,
  dayPercent,
  EMPTY_STATS,
  emptyWeek,
  mondayOf,
  resolveDayGoals,
  vnDate,
  weekdayKey,
  type GoalItem,
  type GoalPlanLike,
} from "@/lib/goals";
import { dayInputSchema, goalItemsSchema, planInputSchema } from "@/lib/validation/goals";

const item = (kind: GoalItem["kind"], unit: GoalItem["unit"], target: number): GoalItem => ({ kind, unit, target });
const plan = (effectiveFrom: string, mon: GoalItem[]): GoalPlanLike => ({ effectiveFrom, days: { ...emptyWeek(), mon } });

// 2026-10-19 is a Monday.
describe("dates", () => {
  it("knows weekdays and Mondays", () => {
    expect(weekdayKey("2026-10-19")).toBe("mon");
    expect(weekdayKey("2026-10-25")).toBe("sun");
    expect(mondayOf("2026-10-25")).toBe("2026-10-19");
    expect(mondayOf("2026-10-19")).toBe("2026-10-19");
    expect(mondayOf("2026-11-01")).toBe("2026-10-26");
  });

  it("uses the Vietnam calendar day", () => {
    // 23:30 Sunday in Vietnam is 16:30 UTC the same day; 00:30 Monday VN is still Sunday in UTC.
    expect(weekdayKey(vnDate(new Date("2026-10-25T16:30:00Z")))).toBe("sun");
    expect(weekdayKey(vnDate(new Date("2026-10-25T17:30:00Z")))).toBe("mon");
  });
});

describe("resolveDayGoals", () => {
  const p1 = plan("2026-10-12", [item("NEW_WORDS", "ITEMS", 5)]);
  const p2 = plan("2026-10-26", [item("EXAM", "ITEMS", 1)]);

  it("uses the plan in effect on that date", () => {
    expect(resolveDayGoals([p1, p2], [], "2026-10-19").items[0].kind).toBe("NEW_WORDS");
    expect(resolveDayGoals([p1, p2], [], "2026-10-26").items[0].kind).toBe("EXAM");
  });

  it("is empty before any plan", () => {
    expect(resolveDayGoals([p1], [], "2026-10-05")).toMatchObject({ source: "NONE", items: [] });
  });

  it("lets a day override win, including rest days", () => {
    const o = { date: "2026-10-19", items: [item("SKILL_READING", "ITEMS", 2)] };
    expect(resolveDayGoals([p1], [o], "2026-10-19")).toMatchObject({ source: "OVERRIDE", items: o.items });
    expect(resolveDayGoals([p1], [{ date: "2026-10-19", items: o.items, off: true }], "2026-10-19")).toMatchObject({ off: true, items: [] });
  });
});

describe("computeProgress", () => {
  const stats = {
    ...EMPTY_STATS,
    minutes: { LISTENING: 12.5 },
    items: { READING: 1, SPEAKING: 1 },
    speakingCount: 2,
    reviewCount: 30,
    newWords: 4,
  };

  it("counts minutes and items from the right counters", () => {
    const p = computeProgress(
      [item("SKILL_LISTENING", "MINUTES", 20), item("SKILL_READING", "ITEMS", 1), item("SKILL_SPEAKING", "ITEMS", 2), item("NEW_WORDS", "ITEMS", 10), item("REVIEW_CARDS", "ITEMS", 20)],
      stats
    );
    expect(p.map((x) => [x.done, x.percent])).toEqual([
      [12, 60],
      [1, 100],
      [3, 100],
      [4, 40],
      [30, 100],
    ]);
    expect(dayPercent(p)).toBe(80);
    expect(dayPercent([])).toBeNull();
  });
});

describe("validators", () => {
  it("limits targets, duplicates, count and units", () => {
    expect(goalItemsSchema.safeParse([item("EXAM", "ITEMS", 1)]).success).toBe(true);
    expect(goalItemsSchema.safeParse([item("EXAM", "ITEMS", 0)]).success).toBe(false);
    expect(goalItemsSchema.safeParse([item("EXAM", "ITEMS", 601)]).success).toBe(false);
    expect(goalItemsSchema.safeParse([item("EXAM", "ITEMS", 1), item("EXAM", "ITEMS", 2)]).success).toBe(false);
    expect(goalItemsSchema.safeParse([item("EXAM", "ITEMS", 1), item("EXAM", "MINUTES", 30)]).success).toBe(true);
    expect(goalItemsSchema.safeParse([item("NEW_WORDS", "MINUTES", 10)]).success).toBe(false);
    const nine = (["SKILL_LISTENING", "SKILL_SPEAKING", "SKILL_READING", "SKILL_WRITING", "GRAMMAR", "ENTERTAINMENT", "NEW_WORDS", "REVIEW_CARDS", "EXAM"] as const).map((k) =>
      item(k, "ITEMS", 1)
    );
    expect(goalItemsSchema.safeParse(nine).success).toBe(false);
    expect(dayInputSchema.safeParse({ items: [], off: true }).success).toBe(true);
  });

  it("requires plans to start on a Monday", () => {
    expect(planInputSchema.safeParse({ effectiveFrom: "2026-10-19", days: emptyWeek() }).success).toBe(true);
    expect(planInputSchema.safeParse({ effectiveFrom: "2026-10-20", days: emptyWeek() }).success).toBe(false);
  });
});
