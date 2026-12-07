// Learner statistics for the dashboard and GET /api/stats.
import { Types } from "mongoose";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import { dueTodayFilter } from "@/lib/flashcards";
import { addDays, currentStreak, vnDate } from "@/lib/streak";
import { Card, DailyStat, Deck, Result, User } from "@/models";

type Status = "NEW" | "LEARNING" | "MASTERED";
type StatusCounts = Record<Status, number>;

export type DayActivity = {
  date: string;
  watchMin: number;
  readMin: number;
  reviewCount: number;
  examCount: number;
  speakingCount: number;
  writingCount: number;
  /** Lessons that counted towards goals (items.*). */
  lessons: number;
  /** Heartbeat study minutes on learning pages (minutes.*); does not keep the streak. */
  studyMin: number;
};

export type DashboardStats = {
  streak: number;
  totalCards: number;
  mastery: StatusCounts;
  decks: ({ deckId: string; name: string; total: number } & StatusCounts)[];
  minutes: {
    last7: { watch: number; read: number };
    last30: { watch: number; read: number };
  };
  examsCompleted: number;
  avgScoreBySkill: { skill: string; avgPercent: number; count: number }[];
  /** Oldest first, exactly 30 days ending today (missing days filled with zeros). */
  activity30: DayActivity[];
  dueToday: {
    total: number;
    decks: { deckId: string; name: string; count: number }[];
    words: { headword: string; meaningVi?: string; deckId: string }[];
  };
};

const emptyCounts = (): StatusCounts => ({ NEW: 0, LEARNING: 0, MASTERED: 0 });

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const uid = new Types.ObjectId(userId);
  const today = vnDate();
  const from30 = addDays(today, -29);
  const from7 = addDays(today, -6);
  const due = dueTodayFilter();

  const [user, deckDocs, cardsByDeck, days, examsCompleted, bySkill, dueByDeck, dueWords] = await Promise.all([
    User.findById(uid).select("streakCount lastActiveDate").lean(),
    Deck.find({ userId: uid }).select("name").sort({ createdAt: 1 }).lean(),
    Card.aggregate<{ _id: { deckId: Types.ObjectId; status: Status }; count: number }>([
      { $match: { userId: uid } },
      { $group: { _id: { deckId: "$deckId", status: "$status" }, count: { $sum: 1 } } },
    ]),
    DailyStat.find({ userId: uid, date: { $gte: from30, $lte: today } })
      .select("date watchMin readMin reviewCount examCount speakingCount writingCount minutes items")
      .lean(),
    Result.countDocuments({ userId: uid, kind: "EXAM" }),
    Result.aggregate<{ _id: string; avg: number; count: number }>([
      { $match: { userId: uid, kind: "EXAM" } },
      { $lookup: { from: "exams", localField: "refId", foreignField: "_id", as: "exam", pipeline: [{ $project: { skill: 1 } }] } },
      { $unwind: "$exam" },
      { $group: { _id: "$exam.skill", avg: { $avg: "$score" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Card.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { userId: uid, ...due } },
      { $group: { _id: "$deckId", count: { $sum: 1 } } },
    ]),
    Card.find({ userId: uid, ...due })
      .sort({ "fsrs.due": 1 })
      .limit(12)
      .select("headword snapshot.meaningVi deckId")
      .lean(),
  ]);

  // Cards per deck by status.
  const deckNames = new Map(deckDocs.map((d) => [String(d._id), d.name]));
  const perDeck = new Map<string, StatusCounts>();
  const mastery = emptyCounts();
  for (const row of cardsByDeck) {
    const key = String(row._id.deckId);
    const counts = perDeck.get(key) ?? emptyCounts();
    const status = (row._id.status ?? "NEW") as Status;
    counts[status] += row.count;
    mastery[status] += row.count;
    perDeck.set(key, counts);
  }
  const decks = deckDocs.map((d) => {
    const counts = perDeck.get(String(d._id)) ?? emptyCounts();
    return { deckId: String(d._id), name: d.name, total: counts.NEW + counts.LEARNING + counts.MASTERED, ...counts };
  });

  // 30-day activity with missing days filled in.
  const sumValues = (o: unknown) =>
    Object.values((o ?? {}) as Record<string, unknown>).reduce<number>((n, v) => n + (typeof v === "number" ? v : 0), 0);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const activity30: DayActivity[] = Array.from({ length: 30 }, (_, i) => {
    const date = addDays(from30, i);
    const d = byDate.get(date);
    return {
      date,
      watchMin: d?.watchMin ?? 0,
      readMin: d?.readMin ?? 0,
      reviewCount: d?.reviewCount ?? 0,
      examCount: d?.examCount ?? 0,
      speakingCount: d?.speakingCount ?? 0,
      writingCount: d?.writingCount ?? 0,
      lessons: sumValues(d?.items),
      studyMin: Math.floor(sumValues(d?.minutes)),
    };
  });
  const sumMinutes = (list: DayActivity[]) => ({
    watch: list.reduce((s, d) => s + d.watchMin, 0),
    read: list.reduce((s, d) => s + d.readMin, 0),
  });

  return {
    streak: currentStreak(user?.lastActiveDate, user?.streakCount ?? 0, today),
    totalCards: mastery.NEW + mastery.LEARNING + mastery.MASTERED,
    mastery,
    decks,
    minutes: {
      last7: sumMinutes(activity30.filter((d) => d.date >= from7)),
      last30: sumMinutes(activity30),
    },
    examsCompleted,
    avgScoreBySkill: bySkill.map((s) => ({
      skill: s._id,
      avgPercent: Math.round(s.avg * 10) / 10,
      count: s.count,
    })),
    activity30,
    dueToday: {
      total: dueByDeck.reduce((s, d) => s + d.count, 0),
      decks: dueByDeck
        .map((d) => ({ deckId: String(d._id), name: deckNames.get(String(d._id)) ?? "Deck", count: d.count }))
        .sort((a, b) => b.count - a.count),
      words: dueWords.map((c) => ({
        headword: c.headword,
        meaningVi: c.snapshot?.meaningVi ?? undefined,
        deckId: String(c.deckId),
      })),
    },
  };
}
