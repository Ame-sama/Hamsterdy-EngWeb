// Exam data access and attempt lifecycle. Grading always happens here, on the
// server, from the answers saved on the Attempt.
import { isValidObjectId, Types } from "mongoose";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import { gradeAnswers, TAKE_PROJECTION, toPublicQuestion, type GradedAnswer, type PublicQuestion } from "@/lib/exam-public";
import { loadScoringConfig, scoreExam, type ExamSkill, type ExamType } from "@/lib/scoring";
import { addDailyStat } from "@/lib/stats";
import { Attempt, Exam, Result } from "@/models";

export const EXAM_TYPES: ExamType[] = ["IELTS", "TOEIC", "QUIZ"];
export const EXAM_SKILLS: ExamSkill[] = ["LISTENING", "READING", "GRAMMAR"];

/** Answers saved slightly after the deadline (network latency) are still accepted. */
const SAVE_GRACE_MS = 5000;

export class ExamError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export type ExamSummary = {
  id: string;
  title: string;
  type: ExamType;
  skill: ExamSkill;
  durationMin: number;
  questionCount: number;
  /** Video lesson the questions belong to (listening exams shown under that lesson). */
  lessonId: string | null;
};

const summaryProject = {
  title: 1,
  lessonId: 1,
  type: 1,
  skill: 1,
  durationMin: 1,
  questionCount: { $size: { $ifNull: ["$questions", []] } },
};

function toSummary(e: Record<string, unknown>): ExamSummary {
  return {
    id: String(e._id),
    title: String(e.title),
    type: e.type as ExamType,
    skill: e.skill as ExamSkill,
    durationMin: Number(e.durationMin),
    questionCount: Number(e.questionCount),
    lessonId: e.lessonId ? String(e.lessonId) : null,
  };
}

/** Lesson page of a listening exam that is attached to a video lesson. */
export function lessonHrefOf(exam: ExamSummary): string | null {
  return exam.skill === "LISTENING" && exam.lessonId ? `/lessons/${exam.lessonId}` : null;
}

/** Exam list without loading question bodies (count via $size). */
export async function listExams(filter: { type?: ExamType; skill?: ExamSkill }): Promise<ExamSummary[]> {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const match: Record<string, string> = {};
  if (filter.type) match.type = filter.type;
  if (filter.skill) match.skill = filter.skill;
  const rows = await Exam.aggregate([{ $match: match }, { $sort: { createdAt: 1 } }, { $project: summaryProject }]);
  return rows.map(toSummary);
}

export async function getExamSummary(examId: string): Promise<ExamSummary | null> {
  if (!isValidObjectId(examId)) return null;
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const [row] = await Exam.aggregate([
    { $match: { _id: new Types.ObjectId(examId) } },
    { $project: summaryProject },
  ]);
  return row ? toSummary(row) : null;
}

/** Questions safe to show before submission (sorted by order). */
async function loadPublicQuestions(examId: Types.ObjectId | string): Promise<PublicQuestion[]> {
  const exam = await Exam.findById(examId, TAKE_PROJECTION).select("questions").lean();
  return (exam?.questions ?? [])
    .map((q) => toPublicQuestion(q))
    .sort((a, b) => a.order - b.order);
}

export type TakeData = {
  attemptId: string;
  deadline: string;
  serverNow: string;
  answers: Record<string, number>;
  questions: PublicQuestion[];
};

type AttemptDoc = {
  _id: Types.ObjectId;
  examId: Types.ObjectId;
  userId: Types.ObjectId;
  deadline: Date;
  answers?: { questionId: Types.ObjectId; chosenIndex: number }[];
};

async function toTakeData(attempt: AttemptDoc): Promise<TakeData> {
  return {
    attemptId: String(attempt._id),
    deadline: attempt.deadline.toISOString(),
    serverNow: new Date().toISOString(),
    answers: Object.fromEntries((attempt.answers ?? []).map((a) => [String(a.questionId), a.chosenIndex])),
    questions: await loadPublicQuestions(attempt.examId),
  };
}

function findInProgress(userId: string, examId: string) {
  return Attempt.findOne({ userId, examId, status: "IN_PROGRESS" })
    .select("examId userId deadline answers")
    .lean<AttemptDoc>();
}

/**
 * Start (or resume) an attempt. An expired in-progress attempt is graded first
 * and a fresh one is created.
 */
export async function startAttempt(userId: string, examId: string): Promise<TakeData> {
  const exam = await getExamSummary(examId);
  if (!exam) throw new ExamError(404, "Không tìm thấy đề thi.");
  if (!exam.questionCount) throw new ExamError(400, "Đề thi chưa có câu hỏi.");

  const existing = await findInProgress(userId, examId);
  if (existing && existing.deadline.getTime() + SAVE_GRACE_MS > Date.now()) return toTakeData(existing);
  if (existing) await finalizeAttempt(userId, existing._id);

  const startedAt = new Date();
  try {
    const created = await Attempt.create({
      userId,
      examId,
      startedAt,
      deadline: new Date(startedAt.getTime() + exam.durationMin * 60_000),
      status: "IN_PROGRESS",
      answers: [],
    });
    return toTakeData(created.toObject() as AttemptDoc);
  } catch (err) {
    // A concurrent start created it first: resume that one.
    if ((err as { code?: number }).code === 11000) {
      const again = await findInProgress(userId, examId);
      if (again) return toTakeData(again);
    }
    throw err;
  }
}

/**
 * The current attempt for the take page. An attempt whose deadline has passed
 * is graded on the spot and reported as expired.
 */
export async function getActiveAttempt(
  userId: string,
  examId: string
): Promise<{ active: TakeData } | { expired: string } | null> {
  if (!isValidObjectId(examId)) return null;
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const attempt = await findInProgress(userId, examId);
  if (!attempt) return null;
  if (attempt.deadline.getTime() + SAVE_GRACE_MS <= Date.now()) {
    await finalizeAttempt(userId, attempt._id);
    return { expired: String(attempt._id) };
  }
  return { active: await toTakeData(attempt) };
}

/** Save draft answers onto the in-progress attempt. */
export async function saveAnswers(
  userId: string,
  examId: string,
  answers: { questionId: string; chosenIndex: number }[]
) {
  if (!isValidObjectId(examId)) throw new ExamError(404, "Không tìm thấy đề thi.");
  await connectDB();
  const attempt = await findInProgress(userId, examId);
  if (!attempt) throw new ExamError(404, "Không có bài làm đang diễn ra.");
  if (attempt.deadline.getTime() + SAVE_GRACE_MS < Date.now()) {
    throw new ExamError(409, "Đã hết giờ làm bài.");
  }

  // Keep only answers for questions in this exam; last answer per question wins.
  const exam = await Exam.findById(examId).select("questions._id").lean();
  const valid = new Set((exam?.questions ?? []).map((q) => String(q._id)));
  const byQuestion = new Map<string, number>();
  for (const a of answers) if (valid.has(a.questionId)) byQuestion.set(a.questionId, a.chosenIndex);

  await Attempt.updateOne(
    { _id: attempt._id, userId, status: "IN_PROGRESS" },
    {
      $set: {
        answers: [...byQuestion].map(([questionId, chosenIndex]) => ({
          questionId: new Types.ObjectId(questionId),
          chosenIndex,
        })),
      },
    }
  );
}

/**
 * Grade an attempt from its saved answers and store the Result. Safe to call
 * twice: only the call that flips IN_PROGRESS -> SUBMITTED grades.
 */
async function finalizeAttempt(userId: string, attemptId: Types.ObjectId) {
  const attempt = await Attempt.findOneAndUpdate(
    { _id: attemptId, userId, status: "IN_PROGRESS" },
    { $set: { status: "SUBMITTED" } },
    { returnDocument: "after" }
  )
    .select("examId answers")
    .lean();
  if (!attempt) return;

  try {
    // Deleting an exam deletes its attempts too, so a missing exam needs no result.
    const exam = await Exam.findById(attempt.examId).select("type skill questions._id questions.correctIndex").lean();
    if (!exam) return;

    const graded = gradeAnswers(exam.questions ?? [], attempt.answers ?? []);
    const { config } = await loadScoringConfig();
    const score = scoreExam(
      { type: exam.type as ExamType, skill: exam.skill as ExamSkill, correct: graded.correct, total: graded.total },
      config
    );

    await Result.create({
      userId,
      kind: "EXAM",
      refId: attempt.examId,
      attemptId: attempt._id,
      score: score.percent,
      bandScore: score.estimated?.value,
      feedback: {
        correct: graded.correct,
        total: graded.total,
        answered: graded.answered,
        scale: score.estimated?.scale ?? null,
        scaleMax: score.estimated?.max ?? null,
      },
      answers: graded.details,
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return; // already recorded
    // Grading failed: reopen the attempt so a retry (submit again, or the next
    // visit once the deadline passed) grades it instead of leaving no result.
    await Attempt.updateOne({ _id: attempt._id, userId, status: "SUBMITTED" }, { $set: { status: "IN_PROGRESS" } }).catch((e) =>
      console.error("reopen attempt failed", e)
    );
    throw err;
  }
  await addDailyStat(userId, "examCount", 1);
}

/** Submit the current attempt; returns its id (idempotent if already submitted). */
export async function submitAttempt(userId: string, examId: string): Promise<string> {
  if (!isValidObjectId(examId)) throw new ExamError(404, "Không tìm thấy đề thi.");
  await connectDB();
  const attempt = await findInProgress(userId, examId);
  if (attempt) {
    await finalizeAttempt(userId, attempt._id);
    return String(attempt._id);
  }
  // Double submit: return the most recent submitted attempt.
  const last = await Attempt.findOne({ userId, examId, status: "SUBMITTED" })
    .sort({ updatedAt: -1 })
    .select("_id")
    .lean();
  if (!last) throw new ExamError(404, "Không có bài làm để nộp.");
  return String(last._id);
}

export type ExamResultView = {
  exam: ExamSummary;
  percent: number;
  correct: number;
  total: number;
  answered: number;
  estimated?: { value: number; scale: "IELTS_BAND" | "TOEIC_SECTION"; max: number };
  submittedAt: string;
  questions: (PublicQuestion & GradedAnswer & { explanation?: string })[];
};

/** Result with answer keys and explanations; only exists after submission. */
export async function getExamResult(userId: string, attemptId: string): Promise<ExamResultView | null> {
  if (!isValidObjectId(attemptId)) return null;
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const result = await Result.findOne({ userId, attemptId, kind: "EXAM" })
    .select("refId score bandScore feedback answers createdAt")
    .lean();
  if (!result) return null;

  const [summary, exam] = await Promise.all([
    getExamSummary(String(result.refId)),
    Exam.findById(result.refId).select("questions").lean(),
  ]);
  if (!summary || !exam) return null;

  const feedback = (result.feedback ?? {}) as {
    correct: number;
    total: number;
    answered: number;
    scale: "IELTS_BAND" | "TOEIC_SECTION" | null;
    scaleMax: number | null;
  };
  const details = new Map(((result.answers ?? []) as GradedAnswer[]).map((d) => [d.questionId, d]));

  return {
    exam: summary,
    percent: result.score,
    correct: feedback.correct,
    total: feedback.total,
    answered: feedback.answered,
    estimated:
      feedback.scale && result.bandScore != null
        ? { value: result.bandScore, scale: feedback.scale, max: feedback.scaleMax ?? 0 }
        : undefined,
    submittedAt: result.createdAt.toISOString(),
    questions: (exam.questions ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((q) => {
        const d = details.get(String(q._id));
        return {
          ...toPublicQuestion(q),
          questionId: String(q._id),
          chosenIndex: d?.chosenIndex ?? null,
          correctIndex: q.correctIndex,
          correct: d?.correct ?? false,
          ...(q.explanation ? { explanation: q.explanation } : {}),
        };
      }),
  };
}

export type LessonQuiz = {
  exam: ExamSummary;
  /** In-progress attempt, if any. */
  active: TakeData | null;
  /** Most recent submitted attempt. */
  last: { attemptId: string; correct: number; total: number } | null;
};

/** The listening exam attached to a video lesson, with the learner's attempt state. */
export async function getLessonQuiz(userId: string, lessonId: string): Promise<LessonQuiz | null> {
  if (!isValidObjectId(lessonId)) return null;
  await connection();
  await connectDB();
  const linked = await Exam.findOne({ lessonId, skill: "LISTENING" }).select("_id").lean();
  if (!linked) return null;
  const exam = await getExamSummary(String(linked._id));
  if (!exam || !exam.questionCount) return null;
  // Grades an attempt whose time ran out, so it shows up as the last result.
  const attempt = await getActiveAttempt(userId, exam.id);
  const result = await Result.findOne({ userId, kind: "EXAM", refId: linked._id })
    .sort({ createdAt: -1 })
    .select("attemptId feedback")
    .lean();
  const feedback = (result?.feedback ?? {}) as { correct?: number; total?: number };
  return {
    exam,
    active: attempt && "active" in attempt ? attempt.active : null,
    last: result?.attemptId
      ? { attemptId: String(result.attemptId), correct: feedback.correct ?? 0, total: feedback.total ?? exam.questionCount }
      : null,
  };
}
