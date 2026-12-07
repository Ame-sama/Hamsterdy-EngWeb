// Site-wide statistics for the admin overview. Callers must have checked the ADMIN role.
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import { addDays, vnDate } from "@/lib/streak";
import { DailyStat, Result, User } from "@/models";

export type Period = "day" | "week" | "month";

export type ActivityPoint = {
  /** Bucket start, YYYY-MM-DD (day/week) or YYYY-MM (month). */
  key: string;
  logins: number;
  watchMin: number;
  exams: number;
};

export type AdminOverview = {
  totalUsers: number;
  totalStudents: number;
  lockedUsers: number;
  /** Learner-days with recorded activity (one DailyStat document each). */
  studySessions: number;
  examsTaken: number;
  avgScore: number | null;
  series: Record<Period, ActivityPoint[]>;
};

const DAYS = 30;
const WEEKS = 12;
const MONTHS = 12;

/** Monday of the week containing `ymd`. */
function mondayOf(ymd: string): string {
  const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(ymd, -((dow + 6) % 7));
}

function monthsBack(ym: string, n: number): string {
  const total = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) - n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

type Bucket = { _id: string; logins: number; watchMin: number; exams: number };

const sums = {
  logins: { $sum: "$loginCount" },
  watchMin: { $sum: "$watchMin" },
  exams: { $sum: "$examCount" },
};

function fill(keys: string[], rows: Bucket[]): ActivityPoint[] {
  const byKey = new Map(rows.map((r) => [r._id, r]));
  return keys.map((key) => {
    const r = byKey.get(key);
    return { key, logins: r?.logins ?? 0, watchMin: r?.watchMin ?? 0, exams: r?.exams ?? 0 };
  });
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();

  const today = vnDate();
  const dayKeys = Array.from({ length: DAYS }, (_, i) => addDays(today, i - DAYS + 1));
  const thisMonday = mondayOf(today);
  const weekKeys = Array.from({ length: WEEKS }, (_, i) => addDays(thisMonday, (i - WEEKS + 1) * 7));
  const thisMonth = today.slice(0, 7);
  const monthKeys = Array.from({ length: MONTHS }, (_, i) => monthsBack(thisMonth, MONTHS - 1 - i));
  const from = [dayKeys[0], weekKeys[0], `${monthKeys[0]}-01`].sort()[0];

  const [userCounts, studySessions, scoreAgg, facets] = await Promise.all([
    User.aggregate<{ _id: null; total: number; students: number; locked: number }>([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          students: { $sum: { $cond: [{ $eq: ["$role", "STUDENT"] }, 1, 0] } },
          locked: { $sum: { $cond: [{ $eq: ["$status", "LOCKED"] }, 1, 0] } },
        },
      },
    ]),
    DailyStat.estimatedDocumentCount(),
    Result.aggregate<{ _id: null; avg: number; count: number }>([
      { $match: { kind: "EXAM" } },
      { $group: { _id: null, avg: { $avg: "$score" }, count: { $sum: 1 } } },
    ]),
    DailyStat.aggregate<{ day: Bucket[]; week: Bucket[]; month: Bucket[] }>([
      { $match: { date: { $gte: from, $lte: today } } },
      { $project: { date: 1, loginCount: 1, watchMin: 1, examCount: 1 } },
      {
        $facet: {
          day: [{ $match: { date: { $gte: dayKeys[0] } } }, { $group: { _id: "$date", ...sums } }],
          week: [
            { $match: { date: { $gte: weekKeys[0] } } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    date: { $dateTrunc: { date: { $dateFromString: { dateString: "$date" } }, unit: "week", startOfWeek: "monday" } },
                  },
                },
                ...sums,
              },
            },
          ],
          month: [
            { $match: { date: { $gte: `${monthKeys[0]}-01` } } },
            { $group: { _id: { $substrBytes: ["$date", 0, 7] }, ...sums } },
          ],
        },
      },
    ]),
  ]);

  const u = userCounts[0];
  const s = scoreAgg[0];
  const f = facets[0] ?? { day: [], week: [], month: [] };
  return {
    totalUsers: u?.total ?? 0,
    totalStudents: u?.students ?? 0,
    lockedUsers: u?.locked ?? 0,
    studySessions,
    examsTaken: s?.count ?? 0,
    avgScore: s ? Math.round(s.avg * 10) / 10 : null,
    series: {
      day: fill(dayKeys, f.day),
      week: fill(weekKeys, f.week),
      month: fill(monthKeys, f.month),
    },
  };
}
