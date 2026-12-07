// Flashcard review sessions: the due queue (learning → review → new, with a
// daily new-card limit), applying a grade with a ReviewLog row, undo, and
// review statistics. Every function is scoped to the given userId.
import { isValidObjectId, Types } from "mongoose";
import { State } from "ts-fsrs";
import { connectDB } from "@/lib/db";
import { endOfTodayVN } from "@/lib/flashcards";
import { newWordsTargetToday } from "@/lib/goal-store";
import {
  intervalLabel,
  LEARN_AHEAD_MS,
  NEW_PER_DAY,
  previewIntervals,
  reviewCard,
  REVIEWS_PER_SESSION,
  type Grade,
  type Preview,
  type StoredFsrs,
} from "@/lib/srs";
import { addDailyStat, vnDate } from "@/lib/stats";
import { Card, ReviewLog } from "@/models";

export const UNDO_WINDOW_MS = 2 * 60 * 1000;

export class ReviewError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export type QueueCard = {
  id: string;
  headword: string;
  ipa?: string;
  pos?: string;
  meaningVi?: string;
  definitionEn?: string;
  example?: string;
  state: number;
  due: string;
  previews: Record<Grade, Preview>;
};

type CardDoc = {
  _id: Types.ObjectId;
  headword: string;
  snapshot?: { ipa?: string | null; pos?: string | null; meaningVi?: string | null; definitionEn?: string | null; example?: string | null } | null;
  contextSentence?: string | null;
  fsrs: StoredFsrs;
};

const CARD_FIELDS = "headword snapshot contextSentence fsrs";

function toQueueCard(c: CardDoc, now: Date): QueueCard {
  return {
    id: String(c._id),
    headword: c.headword,
    ipa: c.snapshot?.ipa ?? undefined,
    pos: c.snapshot?.pos ?? undefined,
    meaningVi: c.snapshot?.meaningVi ?? undefined,
    definitionEn: c.snapshot?.definitionEn ?? undefined,
    example: c.snapshot?.example ?? c.contextSentence ?? undefined,
    state: c.fsrs.state ?? State.New,
    due: new Date(c.fsrs.due).toISOString(),
    previews: previewIntervals(c.fsrs, now),
  };
}

/** Start of today (Asia/Ho_Chi_Minh) as a Date. */
export function startOfTodayVN(now = new Date()): Date {
  return new Date(`${vnDate(now)}T00:00:00+07:00`);
}

/**
 * New cards the learner may still start today (across all decks): NEW_PER_DAY,
 * raised to today's "Từ vựng mới" goal when that is higher.
 */
export async function newCardsLeftToday(userId: string, now = new Date()): Promise<number> {
  const [started, target] = await Promise.all([
    ReviewLog.countDocuments({ userId, stateBefore: State.New, reviewedAt: { $gte: startOfTodayVN(now) } }),
    newWordsTargetToday(userId),
  ]);
  return Math.max(0, Math.max(NEW_PER_DAY, target) - started);
}

export type ReviewQueue = { cards: QueueCard[]; newLeftToday: number; moreDue: number };

/**
 * Up to REVIEWS_PER_SESSION cards: learning/relearning cards due within the
 * learn-ahead window first, then due review cards (oldest first), then new
 * cards up to today's remaining new-card allowance.
 */
export async function loadQueue(userId: string, deckId: string, now = new Date()): Promise<ReviewQueue> {
  await connectDB();
  const base = { userId: new Types.ObjectId(userId), deckId: new Types.ObjectId(deckId) };
  const learnBefore = new Date(now.getTime() + LEARN_AHEAD_MS);

  const learning = await Card.find({ ...base, "fsrs.state": { $in: [State.Learning, State.Relearning] }, "fsrs.due": { $lte: learnBefore } })
    .sort({ "fsrs.due": 1 })
    .limit(REVIEWS_PER_SESSION)
    .select(CARD_FIELDS)
    .lean<CardDoc[]>();
  const reviews = await Card.find({ ...base, "fsrs.state": State.Review, "fsrs.due": { $lte: now } })
    .sort({ "fsrs.due": 1 })
    .limit(REVIEWS_PER_SESSION - learning.length)
    .select(CARD_FIELDS)
    .lean<CardDoc[]>();

  const newLeftToday = await newCardsLeftToday(userId, now);
  const roomForNew = Math.min(newLeftToday, REVIEWS_PER_SESSION - learning.length - reviews.length);
  const fresh =
    roomForNew > 0
      ? await Card.find({ ...base, "fsrs.state": State.New }).sort({ createdAt: 1 }).limit(roomForNew).select(CARD_FIELDS).lean<CardDoc[]>()
      : [];

  const picked = [...learning, ...reviews, ...fresh];
  const dueTotal = await Card.countDocuments({
    ...base,
    $or: [
      { "fsrs.state": { $in: [State.Learning, State.Relearning] }, "fsrs.due": { $lte: learnBefore } },
      { "fsrs.state": State.Review, "fsrs.due": { $lte: now } },
    ],
  });
  const dueServed = learning.length + reviews.length;
  return {
    cards: picked.map((c) => toQueueCard(c, now)),
    newLeftToday: Math.max(0, newLeftToday - fresh.length),
    moreDue: Math.max(0, dueTotal - dueServed),
  };
}

export type ReviewResult = { status: string; due: string; intervalLabel: string; card: QueueCard; logId: string };

/** Grade one card: update its schedule (guarded against double submits) and log the review. */
export async function applyReview(userId: string, cardId: string, grade: Grade, now = new Date()): Promise<ReviewResult> {
  if (!isValidObjectId(cardId)) throw new ReviewError(404, "Không tìm thấy thẻ.");
  await connectDB();
  const card = await Card.findOne({ _id: cardId, userId }).select(`${CARD_FIELDS} deckId status`).lean<CardDoc & { deckId: Types.ObjectId; status?: string }>();
  if (!card?.fsrs) throw new ReviewError(404, "Không tìm thấy thẻ.");

  const before = card.fsrs;
  const { fsrs, status } = reviewCard(before, grade, now);
  // Guard on reps so a double submit can't apply the same review twice.
  const res = await Card.updateOne({ _id: cardId, userId, "fsrs.reps": before.reps ?? 0 }, { $set: { fsrs, status } });
  if (!res.modifiedCount) throw new ReviewError(409, "Thẻ vừa được cập nhật ở nơi khác.");

  const log = await ReviewLog.create({
    userId,
    cardId,
    deckId: card.deckId,
    grade,
    stateBefore: before.state ?? State.New,
    fsrsBefore: before,
    statusBefore: card.status ?? "NEW",
    due: fsrs.due,
    stability: fsrs.stability,
    difficulty: fsrs.difficulty,
    scheduledDays: fsrs.scheduledDays ?? 0,
    reviewedAt: now,
  });
  await addDailyStat(userId, "reviewCount", 1);

  return {
    status,
    due: fsrs.due.toISOString(),
    intervalLabel: intervalLabel(fsrs.due, now),
    card: toQueueCard({ ...card, fsrs }, now),
    logId: String(log._id),
  };
}

/**
 * Undo the learner's latest review if it is under 2 minutes old and the card
 * hasn't been reviewed again since. Returns the restored card.
 */
export async function undoLastReview(userId: string, now = new Date()): Promise<{ card: QueueCard; grade: Grade }> {
  await connectDB();
  const log = await ReviewLog.findOne({ userId }).sort({ reviewedAt: -1 }).lean();
  if (!log) throw new ReviewError(404, "Không có lượt ôn nào để hoàn tác.");
  if (now.getTime() - new Date(log.reviewedAt).getTime() > UNDO_WINDOW_MS) {
    throw new ReviewError(409, "Chỉ có thể hoàn tác trong vòng 2 phút sau khi chấm.");
  }
  const before = log.fsrsBefore as StoredFsrs;
  const restored = await Card.findOneAndUpdate(
    { _id: log.cardId, userId, "fsrs.reps": (before.reps ?? 0) + 1 },
    { $set: { fsrs: before, status: log.statusBefore } },
    { returnDocument: "after" }
  )
    .select(CARD_FIELDS)
    .lean<CardDoc>();
  if (!restored) {
    if (!(await Card.exists({ _id: log.cardId, userId }))) throw new ReviewError(404, "Thẻ đã bị xóa, không thể hoàn tác.");
    throw new ReviewError(409, "Thẻ đã được ôn lại, không thể hoàn tác.");
  }

  await ReviewLog.deleteOne({ _id: log._id });
  await addDailyStat(userId, "reviewCount", -1);
  return { card: toQueueCard(restored, now), grade: log.grade as Grade };
}

// ---------- statistics ----------

export type ReviewStats = {
  newCount: number;
  learningCount: number;
  dueToday: number;
  /** Cards falling due on each of the next 7 days (index 0 = tomorrow). */
  forecast: { date: string; count: number }[];
  /** Share of review-state cards recalled (not "Again") over 30 days; null without reviews. */
  retention30: number | null;
  reviews30: number;
};

/** Counts and forecast for one deck, or for all of the learner's decks. */
export async function getReviewStats(userId: string, deckId?: string, now = new Date()): Promise<ReviewStats> {
  await connectDB();
  const uid = new Types.ObjectId(userId);
  const scope = deckId ? { userId: uid, deckId: new Types.ObjectId(deckId) } : { userId: uid };
  const endToday = endOfTodayVN();
  const endWeek = new Date(endToday.getTime() + 7 * 86_400_000);
  const since = new Date(now.getTime() - 30 * 86_400_000);

  const [byState, dueToday, upcoming, logs] = await Promise.all([
    Card.aggregate<{ _id: number; n: number }>([{ $match: scope }, { $group: { _id: "$fsrs.state", n: { $sum: 1 } } }]),
    Card.countDocuments({ ...scope, "fsrs.state": { $ne: State.New }, "fsrs.due": { $lte: endToday } }),
    Card.aggregate<{ _id: string; n: number }>([
      { $match: { ...scope, "fsrs.state": { $ne: State.New }, "fsrs.due": { $gt: endToday, $lte: endWeek } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$fsrs.due", timezone: "Asia/Ho_Chi_Minh" } }, n: { $sum: 1 } } },
    ]),
    ReviewLog.aggregate<{ _id: null; total: number; recalled: number }>([
      { $match: { ...scope, stateBefore: State.Review, reviewedAt: { $gte: since } } },
      { $group: { _id: null, total: { $sum: 1 }, recalled: { $sum: { $cond: [{ $eq: ["$grade", "AGAIN"] }, 0, 1] } } } },
    ]),
  ]);

  const count = (states: number[]) => byState.filter((s) => states.includes(s._id ?? State.New)).reduce((a, s) => a + s.n, 0);
  const upcomingByDay = new Map(upcoming.map((u) => [u._id, u.n]));
  const today = vnDate(now);
  const forecast = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.parse(`${today}T00:00:00Z`) + (i + 1) * 86_400_000).toISOString().slice(0, 10);
    return { date, count: upcomingByDay.get(date) ?? 0 };
  });
  const total = logs[0]?.total ?? 0;
  return {
    newCount: count([State.New]),
    learningCount: count([State.Learning, State.Relearning]),
    dueToday,
    forecast,
    retention30: total ? Math.round(((logs[0]?.recalled ?? 0) / total) * 100) : null,
    reviews30: total,
  };
}
