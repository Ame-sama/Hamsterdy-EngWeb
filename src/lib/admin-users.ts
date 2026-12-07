// User management and learner history for the admin CMS. Callers must have
// checked the ADMIN role.
import { isValidObjectId, Types } from "mongoose";
import { connection } from "next/server";
import { AdminInputError } from "@/lib/admin-courses";
import { lockUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { currentStreak, vnDate } from "@/lib/streak";
import type { UserAction } from "@/lib/validation/admin";
import { DailyStat, Exam, Lesson, Result, User } from "@/models";

export const USERS_PAGE_SIZE = 20;

export type AdminUserRow = {
  id: string;
  fullName: string;
  email: string;
  role: "STUDENT" | "ADMIN";
  status: "ACTIVE" | "LOCKED";
  streak: number;
  createdAt: string;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listUsersAdmin(q: string, page: number) {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const filter = q
    ? { $or: [{ fullName: { $regex: escapeRegex(q), $options: "i" } }, { email: { $regex: escapeRegex(q), $options: "i" } }] }
    : {};
  const total = await User.countDocuments(filter);
  const pageCount = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const users = await User.find(filter)
    .select("fullName email role status streakCount lastActiveDate createdAt")
    .sort({ createdAt: -1, _id: -1 })
    .skip((current - 1) * USERS_PAGE_SIZE)
    .limit(USERS_PAGE_SIZE)
    .lean();
  const today = vnDate();
  const rows: AdminUserRow[] = users.map((u) => ({
    id: String(u._id),
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    status: u.status,
    streak: currentStreak(u.lastActiveDate, u.streakCount ?? 0, today),
    createdAt: u.createdAt.toISOString(),
  }));
  return { rows, total, page: current, pageCount };
}

/** Lock/unlock or change the role of a user. Admins cannot lock or demote themselves. */
export async function applyUserAction(actorId: string, targetId: string, action: UserAction) {
  if (!isValidObjectId(targetId)) throw new AdminInputError(404, "Không tìm thấy tài khoản.");
  await connectDB();
  const target = await User.findById(targetId).select("_id").lean();
  if (!target) throw new AdminInputError(404, "Không tìm thấy tài khoản.");
  const self = actorId === targetId;

  if (action.action === "lock") {
    if (self) throw new AdminInputError(400, "Bạn không thể tự khóa tài khoản của mình.");
    await lockUser(targetId);
  } else if (action.action === "unlock") {
    await User.updateOne({ _id: targetId }, { $set: { status: "ACTIVE" } });
  } else {
    if (self && action.role !== "ADMIN") throw new AdminInputError(400, "Bạn không thể tự hạ quyền của mình.");
    await User.updateOne({ _id: targetId }, { $set: { role: action.role } });
  }
}

export type HistoryItem = {
  id: string;
  kind: "EXAM" | "SPEAKING";
  title: string;
  lessonTitle?: string;
  skill?: string;
  score: number;
  bandScore?: number;
  correct?: number;
  total?: number;
  /** AI feedback text (speaking), when present. */
  aiFeedback?: string;
  createdAt: string;
};

export const HISTORY_LIMIT = 100;

/** Readable text from a free-form AI feedback value. */
function feedbackText(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value !== "object") return String(value);
  const obj = value as Record<string, unknown>;
  for (const key of ["summary", "comment", "feedback", "text", "overall"]) {
    if (typeof obj[key] === "string" && obj[key]) return obj[key] as string;
  }
  const parts = Object.entries(obj)
    .filter(([, v]) => typeof v === "string" || typeof v === "number")
    .map(([k, v]) => `${k}: ${v}`);
  return parts.length ? parts.join(" · ") : undefined;
}

export async function getUserHistory(id: string) {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  const uid = new Types.ObjectId(id);
  const user = await User.findById(uid)
    .select("fullName email role status level focusSkill streakCount lastActiveDate createdAt")
    .lean();
  if (!user) return null;

  const [results, resultCount, examAvg, totals] = await Promise.all([
    Result.find({ userId: uid })
      .select("kind refId score bandScore feedback createdAt")
      .sort({ createdAt: -1 })
      .limit(HISTORY_LIMIT)
      .lean(),
    Result.countDocuments({ userId: uid }),
    Result.aggregate<{ avg: number }>([
      { $match: { userId: uid, kind: "EXAM" } },
      { $group: { _id: null, avg: { $avg: "$score" } } },
    ]),
    DailyStat.aggregate<{ days: number; watchMin: number; readMin: number; reviewCount: number }>([
      { $match: { userId: uid } },
      {
        $group: {
          _id: null,
          days: { $sum: 1 },
          watchMin: { $sum: "$watchMin" },
          readMin: { $sum: "$readMin" },
          reviewCount: { $sum: "$reviewCount" },
        },
      },
    ]),
  ]);

  const examIds = results.filter((r) => r.kind === "EXAM").map((r) => r.refId);
  const exams = examIds.length
    ? await Exam.find({ _id: { $in: examIds } }).select("title skill lessonId").lean()
    : [];
  const lessonIds = exams.map((e) => e.lessonId).filter((x): x is Types.ObjectId => !!x);
  const lessons = lessonIds.length ? await Lesson.find({ _id: { $in: lessonIds } }).select("title").lean() : [];
  const examById = new Map(exams.map((e) => [String(e._id), e]));
  const lessonById = new Map(lessons.map((l) => [String(l._id), l.title]));

  const history: HistoryItem[] = results.map((r) => {
    const fb = (r.feedback ?? {}) as Record<string, unknown>;
    if (r.kind === "EXAM") {
      const exam = examById.get(String(r.refId));
      return {
        id: String(r._id),
        kind: "EXAM",
        title: exam?.title ?? "Đề thi đã xóa",
        lessonTitle: exam?.lessonId ? lessonById.get(String(exam.lessonId)) : undefined,
        skill: exam?.skill,
        score: r.score,
        bandScore: r.bandScore ?? undefined,
        correct: typeof fb.correct === "number" ? fb.correct : undefined,
        total: typeof fb.total === "number" ? fb.total : undefined,
        createdAt: r.createdAt.toISOString(),
      };
    }
    return {
      id: String(r._id),
      kind: "SPEAKING",
      title: "Luyện nói AI",
      score: r.score,
      bandScore: r.bandScore ?? undefined,
      aiFeedback: feedbackText(r.feedback),
      createdAt: r.createdAt.toISOString(),
    };
  });

  const t = totals[0];
  return {
    user: {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      level: user.level ?? null,
      createdAt: user.createdAt.toISOString(),
      lastActiveDate: user.lastActiveDate ?? null,
      streak: currentStreak(user.lastActiveDate, user.streakCount ?? 0, vnDate()),
    },
    summary: {
      studyDays: t?.days ?? 0,
      watchMin: t?.watchMin ?? 0,
      readMin: t?.readMin ?? 0,
      reviewCount: t?.reviewCount ?? 0,
      resultCount,
      avgExamScore: examAvg[0] ? Math.round(examAvg[0].avg * 10) / 10 : null,
    },
    history,
  };
}
