// Weekly learning goals: shared types, labels and pure logic (no DB).
// A day's goals come from its override if it has one, else from the weekly
// plan in effect that day (the plan with the latest effectiveFrom ≤ date).
// Client-safe: no imports of DB code (the date helpers mirror lib/streak.ts).

const VN_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
const DAY_MS = 86_400_000;

/** Calendar date in Asia/Ho_Chi_Minh as YYYY-MM-DD. */
export function vnDate(at: Date = new Date()): string {
  return VN_DATE.format(at);
}

/** YYYY-MM-DD shifted by `days`. */
export function addDays(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export const GOAL_KINDS = [
  "SKILL_LISTENING",
  "SKILL_SPEAKING",
  "SKILL_READING",
  "SKILL_WRITING",
  "GRAMMAR",
  "ENTERTAINMENT",
  "NEW_WORDS",
  "REVIEW_CARDS",
  "EXAM",
] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];

export const GOAL_UNITS = ["MINUTES", "ITEMS"] as const;
export type GoalUnit = (typeof GOAL_UNITS)[number];

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const MAX_GOAL_ITEMS = 8;
export const MAX_GOAL_TARGET = 600;
/** Minutes credited per heartbeat, and the daily cap per activity. */
export const PING_MINUTES = 0.5;
export const MAX_MINUTES_PER_DAY = 240;

export type GoalItem = { kind: GoalKind; unit: GoalUnit; target: number };
export type WeekDays = Record<Weekday, GoalItem[]>;
export type GoalPlanLike = { effectiveFrom: string; days: WeekDays };
export type GoalOverrideLike = { date: string; items: GoalItem[]; off?: boolean | null };

export const GOAL_KIND_LABEL: Record<GoalKind, string> = {
  SKILL_LISTENING: "Nghe",
  SKILL_SPEAKING: "Nói",
  SKILL_READING: "Đọc",
  SKILL_WRITING: "Viết",
  GRAMMAR: "Ngữ pháp",
  ENTERTAINMENT: "Giải trí (phim, truyện)",
  NEW_WORDS: "Từ vựng mới",
  REVIEW_CARDS: "Ôn flashcard",
  EXAM: "Làm đề",
};

/** Word used for an ITEMS target of each kind. */
export const ITEM_NOUN: Record<GoalKind, string> = {
  SKILL_LISTENING: "bài",
  SKILL_SPEAKING: "bài nói",
  SKILL_READING: "bài",
  SKILL_WRITING: "bài viết",
  GRAMMAR: "bài",
  ENTERTAINMENT: "phim/truyện",
  NEW_WORDS: "từ",
  REVIEW_CARDS: "thẻ",
  EXAM: "đề",
};

/** Kinds that can only be counted, not timed. */
const ITEMS_ONLY: ReadonlySet<GoalKind> = new Set(["NEW_WORDS", "REVIEW_CARDS"]);
export function allowedUnits(kind: GoalKind): GoalUnit[] {
  return ITEMS_ONLY.has(kind) ? ["ITEMS"] : ["MINUTES", "ITEMS"];
}

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  mon: "Thứ 2",
  tue: "Thứ 3",
  wed: "Thứ 4",
  thu: "Thứ 5",
  fri: "Thứ 6",
  sat: "Thứ 7",
  sun: "Chủ nhật",
};

/** Activities timed by the heartbeat (minutes) and counted per lesson opened (items). */
export const ACTIVITY_KINDS = ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "ENTERTAINMENT", "EXAM"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

const ACTIVITY_OF: Record<GoalKind, ActivityKind | null> = {
  SKILL_LISTENING: "LISTENING",
  SKILL_SPEAKING: "SPEAKING",
  SKILL_READING: "READING",
  SKILL_WRITING: "WRITING",
  GRAMMAR: "GRAMMAR",
  ENTERTAINMENT: "ENTERTAINMENT",
  EXAM: "EXAM",
  NEW_WORDS: null,
  REVIEW_CARDS: null,
};

// ---------- dates (YYYY-MM-DD, Asia/Ho_Chi_Minh calendar days) ----------

/** "mon".."sun" of a YYYY-MM-DD calendar date. */
export function weekdayKey(date: string): Weekday {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return WEEKDAYS[(dow + 6) % 7];
}

/** Monday of the week containing `date`. */
export function mondayOf(date: string): string {
  return addDays(date, -WEEKDAYS.indexOf(weekdayKey(date)));
}

export function weekDates(monday: string): string[] {
  return WEEKDAYS.map((_, i) => addDays(monday, i));
}

export function todayVN(now = new Date()): string {
  return vnDate(now);
}

// ---------- resolving goals ----------

export type ResolvedDay = { date: string; source: "OVERRIDE" | "PLAN" | "NONE"; off: boolean; items: GoalItem[] };

/** The plan in effect on `date`: latest effectiveFrom that is not after it. */
export function planFor(plans: GoalPlanLike[], date: string): GoalPlanLike | null {
  let best: GoalPlanLike | null = null;
  for (const p of plans) if (p.effectiveFrom <= date && (!best || p.effectiveFrom > best.effectiveFrom)) best = p;
  return best;
}

export function resolveDayGoals(plans: GoalPlanLike[], overrides: GoalOverrideLike[], date: string): ResolvedDay {
  const o = overrides.find((x) => x.date === date);
  if (o) return { date, source: "OVERRIDE", off: !!o.off, items: o.off ? [] : o.items };
  const plan = planFor(plans, date);
  if (!plan) return { date, source: "NONE", off: false, items: [] };
  return { date, source: "PLAN", off: false, items: plan.days[weekdayKey(date)] ?? [] };
}

// ---------- progress ----------

export type DayStats = {
  minutes: Partial<Record<ActivityKind, number>>;
  items: Partial<Record<ActivityKind, number>>;
  reviewCount: number;
  examCount: number;
  speakingCount: number;
  writingCount: number;
  newWords: number;
};

export const EMPTY_STATS: DayStats = { minutes: {}, items: {}, reviewCount: 0, examCount: 0, speakingCount: 0, writingCount: 0, newWords: 0 };

/** Amount done today for one goal item. */
export function doneFor(item: GoalItem, s: DayStats): number {
  const act = ACTIVITY_OF[item.kind];
  if (item.unit === "MINUTES") return act ? Math.floor(s.minutes[act] ?? 0) : 0;
  switch (item.kind) {
    case "NEW_WORDS":
      return s.newWords;
    case "REVIEW_CARDS":
      return s.reviewCount;
    case "EXAM":
      return s.examCount;
    case "SKILL_SPEAKING":
      return s.speakingCount + (s.items.SPEAKING ?? 0);
    case "SKILL_WRITING":
      return s.writingCount + (s.items.WRITING ?? 0);
    default:
      return act ? (s.items[act] ?? 0) : 0;
  }
}

export type ItemProgress = GoalItem & { done: number; percent: number };

export function computeProgress(items: GoalItem[], stats: DayStats): ItemProgress[] {
  return items.map((it) => {
    const done = doneFor(it, stats);
    return { ...it, done, percent: Math.min(100, Math.round((done / it.target) * 100)) };
  });
}

/** Average completion of a day's items; null when there are no goals. */
export function dayPercent(progress: ItemProgress[]): number | null {
  if (!progress.length) return null;
  return Math.round(progress.reduce((s, p) => s + p.percent, 0) / progress.length);
}

export function formatTarget(item: GoalItem): string {
  return item.unit === "MINUTES" ? `${item.target} phút` : `${item.target} ${ITEM_NOUN[item.kind]}`;
}

// ---------- presets ----------

const g = (kind: GoalKind, unit: GoalUnit, target: number): GoalItem => ({ kind, unit, target });

export const GOAL_PRESETS: { id: string; label: string; days: WeekDays }[] = [
  {
    id: "light",
    label: "Nhẹ nhàng",
    days: {
      mon: [g("ENTERTAINMENT", "MINUTES", 15), g("NEW_WORDS", "ITEMS", 5), g("REVIEW_CARDS", "ITEMS", 20)],
      tue: [g("SKILL_LISTENING", "MINUTES", 10), g("REVIEW_CARDS", "ITEMS", 20)],
      wed: [g("ENTERTAINMENT", "MINUTES", 15), g("NEW_WORDS", "ITEMS", 5), g("REVIEW_CARDS", "ITEMS", 20)],
      thu: [g("SKILL_READING", "ITEMS", 1), g("REVIEW_CARDS", "ITEMS", 20)],
      fri: [g("ENTERTAINMENT", "MINUTES", 15), g("NEW_WORDS", "ITEMS", 5), g("REVIEW_CARDS", "ITEMS", 20)],
      sat: [g("ENTERTAINMENT", "MINUTES", 20)],
      sun: [],
    },
  },
  {
    id: "balanced",
    label: "Cân bằng",
    days: {
      mon: [g("SKILL_LISTENING", "MINUTES", 20), g("NEW_WORDS", "ITEMS", 10), g("REVIEW_CARDS", "ITEMS", 30)],
      tue: [g("SKILL_SPEAKING", "ITEMS", 2), g("GRAMMAR", "ITEMS", 1), g("REVIEW_CARDS", "ITEMS", 30)],
      wed: [g("SKILL_READING", "ITEMS", 1), g("NEW_WORDS", "ITEMS", 10), g("REVIEW_CARDS", "ITEMS", 30)],
      thu: [g("SKILL_WRITING", "ITEMS", 1), g("REVIEW_CARDS", "ITEMS", 30)],
      fri: [g("SKILL_LISTENING", "MINUTES", 20), g("NEW_WORDS", "ITEMS", 10), g("REVIEW_CARDS", "ITEMS", 30)],
      sat: [g("ENTERTAINMENT", "MINUTES", 30), g("EXAM", "ITEMS", 1)],
      sun: [g("REVIEW_CARDS", "ITEMS", 50)],
    },
  },
  {
    id: "exam",
    label: "Luyện thi",
    days: {
      mon: [g("EXAM", "ITEMS", 1), g("NEW_WORDS", "ITEMS", 15), g("REVIEW_CARDS", "ITEMS", 40)],
      tue: [g("SKILL_WRITING", "ITEMS", 1), g("NEW_WORDS", "ITEMS", 15), g("REVIEW_CARDS", "ITEMS", 40)],
      wed: [g("EXAM", "ITEMS", 1), g("SKILL_SPEAKING", "ITEMS", 2), g("REVIEW_CARDS", "ITEMS", 40)],
      thu: [g("SKILL_WRITING", "ITEMS", 1), g("NEW_WORDS", "ITEMS", 15), g("REVIEW_CARDS", "ITEMS", 40)],
      fri: [g("EXAM", "ITEMS", 1), g("SKILL_SPEAKING", "ITEMS", 2), g("REVIEW_CARDS", "ITEMS", 40)],
      sat: [g("EXAM", "ITEMS", 2), g("REVIEW_CARDS", "ITEMS", 40)],
      sun: [g("REVIEW_CARDS", "ITEMS", 60)],
    },
  },
];

export const emptyWeek = (): WeekDays => ({ mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] });
