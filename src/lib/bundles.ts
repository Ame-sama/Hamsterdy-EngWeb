// Full 4-skill tests (ExamBundle): Nghe → Đọc → Viết → Nói, taken in order.
// Listening/Reading reuse the exam attempt flow (their deadline is the exam
// Attempt's); Writing/Speaking parts get their own server deadline when
// started. Learners may pause between parts. Every read reconciles parts
// that finished elsewhere (exam submitted, deadline passed) and builds the
// summary once all four are settled.
import { isValidObjectId, Types } from "mongoose";
import { connection } from "next/server";
import { BUNDLE_SKILLS, percentToBand, summarizeBundle, type BundleSkill, type BundleSummary, type BundleType, type PartScore } from "@/lib/bundle-scoring";
import { connectDB } from "@/lib/db";
import { getActiveAttempt, startAttempt } from "@/lib/exams";
import { Attempt, BundleAttempt, Exam, ExamBundle, Result, SpeakingTopic, WritingPrompt } from "@/models";

/** Writing/speaking answers may arrive this long after the part deadline (network, AI latency). */
export const PART_GRACE_MS = 2 * 60 * 1000;

export class BundleError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export const PART_LABEL: Record<BundleSkill, string> = {
  LISTENING: "Nghe",
  READING: "Đọc",
  WRITING: "Viết",
  SPEAKING: "Nói",
};

type BundleDoc = {
  _id: Types.ObjectId;
  title: string;
  type: BundleType;
  level?: string | null;
  listeningExamId: Types.ObjectId;
  readingExamId: Types.ObjectId;
  writingPromptId: Types.ObjectId;
  writingMin: number;
  speakingTopicId: Types.ObjectId;
  speakingMin: number;
};

type PartDoc = {
  skill: BundleSkill;
  status: "NOT_STARTED" | "IN_PROGRESS" | "DONE" | "EXPIRED";
  attemptId?: Types.ObjectId | null;
  startedAt?: Date | null;
  deadline?: Date | null;
  draft?: string | null;
  resultId?: Types.ObjectId | null;
};

type AttemptDoc = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  bundleId: Types.ObjectId;
  status: "IN_PROGRESS" | "SUBMITTED";
  parts: PartDoc[];
  summary?: BundleSummary | null;
  createdAt: Date;
  updatedAt: Date;
};

export type BundlePartInfo = {
  skill: BundleSkill;
  title: string;
  durationMin: number;
  /** Exam id (Listening/Reading), writing prompt or speaking topic id. */
  refId: string;
  detail: string;
};

export type BundleInfo = {
  id: string;
  title: string;
  type: BundleType;
  level: string | null;
  parts: BundlePartInfo[];
  totalMin: number;
};

async function loadBundle(id: string | Types.ObjectId): Promise<BundleDoc | null> {
  return ExamBundle.findById(id).lean<BundleDoc>();
}

/** Titles and durations for the four parts (exams' questions are not loaded). */
async function describe(b: BundleDoc): Promise<BundleInfo> {
  const [exams, prompt, topic] = await Promise.all([
    Exam.aggregate<{ _id: Types.ObjectId; title: string; durationMin: number; n: number }>([
      { $match: { _id: { $in: [b.listeningExamId, b.readingExamId] } } },
      { $project: { title: 1, durationMin: 1, n: { $size: { $ifNull: ["$questions", []] } } } },
    ]),
    WritingPrompt.findById(b.writingPromptId).select("title minWords maxWords").lean(),
    SpeakingTopic.findById(b.speakingTopicId).select("title").lean(),
  ]);
  const exam = (id: Types.ObjectId) => exams.find((e) => String(e._id) === String(id));
  const L = exam(b.listeningExamId);
  const R = exam(b.readingExamId);
  const parts: BundlePartInfo[] = [
    { skill: "LISTENING", title: L?.title ?? "(đề đã bị xóa)", durationMin: L?.durationMin ?? 0, refId: String(b.listeningExamId), detail: `${L?.n ?? 0} câu trắc nghiệm` },
    { skill: "READING", title: R?.title ?? "(đề đã bị xóa)", durationMin: R?.durationMin ?? 0, refId: String(b.readingExamId), detail: `${R?.n ?? 0} câu trắc nghiệm` },
    { skill: "WRITING", title: prompt?.title ?? "(đề đã bị xóa)", durationMin: b.writingMin, refId: String(b.writingPromptId), detail: prompt ? `${prompt.minWords}–${prompt.maxWords} từ` : "" },
    { skill: "SPEAKING", title: topic?.title ?? "(chủ đề đã bị xóa)", durationMin: b.speakingMin, refId: String(b.speakingTopicId), detail: "Ghi âm tối đa 60 giây" },
  ];
  return {
    id: String(b._id),
    title: b.title,
    type: b.type,
    level: b.level ?? null,
    parts,
    totalMin: parts.reduce((s, p) => s + p.durationMin, 0),
  };
}

export async function getBundleInfo(id: string): Promise<BundleInfo | null> {
  if (!isValidObjectId(id)) return null;
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const b = await loadBundle(id);
  return b ? describe(b) : null;
}

export async function listBundles(): Promise<BundleInfo[]> {
  await connection();
  await connectDB();
  const bundles = await ExamBundle.find().sort({ level: 1, createdAt: 1 }).lean<BundleDoc[]>();
  return Promise.all(bundles.map(describe));
}

/** The learner's in-progress attempt id for a bundle, if any. */
export async function activeBundleAttemptId(userId: string, bundleId: string): Promise<string | null> {
  if (!isValidObjectId(bundleId)) return null;
  await connectDB();
  const a = await BundleAttempt.findOne({ userId, bundleId, status: "IN_PROGRESS" }).select("_id").lean();
  return a ? String(a._id) : null;
}

/** Start a full test, or resume the one already in progress. */
export async function startBundle(userId: string, bundleId: string): Promise<string> {
  if (!isValidObjectId(bundleId)) throw new BundleError(404, "Không tìm thấy bài thi.");
  await connectDB();
  const b = await loadBundle(bundleId);
  if (!b) throw new BundleError(404, "Không tìm thấy bài thi.");
  const existing = await activeBundleAttemptId(userId, bundleId);
  if (existing) return existing;
  try {
    const created = await BundleAttempt.create({
      userId,
      bundleId,
      parts: BUNDLE_SKILLS.map((skill) => ({ skill, status: "NOT_STARTED" })),
    });
    return String(created._id);
  } catch (err) {
    // Concurrent start: resume the attempt the other request created.
    if ((err as { code?: number }).code === 11000) {
      const again = await activeBundleAttemptId(userId, bundleId);
      if (again) return again;
    }
    throw err;
  }
}

async function loadOwnAttempt(userId: string, attemptId: string): Promise<AttemptDoc | null> {
  if (!isValidObjectId(attemptId)) return null;
  return BundleAttempt.findOne({ _id: attemptId, userId }).lean<AttemptDoc>();
}

const setPart = (attemptId: Types.ObjectId, skill: BundleSkill, fromStatus: PartDoc["status"][], set: Record<string, unknown>) =>
  BundleAttempt.updateOne(
    { _id: attemptId },
    { $set: Object.fromEntries(Object.entries(set).map(([k, v]) => [`parts.$[p].${k}`, v])) },
    { arrayFilters: [{ "p.skill": skill, "p.status": { $in: fromStatus } }] }
  );

/** Bring part statuses up to date and finalise the attempt when all parts are settled. */
async function reconcile(userId: string, a: AttemptDoc, b: BundleDoc): Promise<AttemptDoc> {
  if (a.status !== "IN_PROGRESS") return a;
  const now = Date.now();
  let changed = false;

  for (const part of a.parts) {
    if (part.status !== "IN_PROGRESS") continue;
    if (part.skill === "LISTENING" || part.skill === "READING") {
      if (!part.attemptId) continue;
      const examId = part.skill === "LISTENING" ? b.listeningExamId : b.readingExamId;
      const exam = await Attempt.findById(part.attemptId).select("status deadline").lean();
      // An expired exam attempt is graded by getActiveAttempt from its saved answers.
      if (exam?.status === "IN_PROGRESS" && exam.deadline.getTime() < now) await getActiveAttempt(userId, String(examId));
      const result = await Result.findOne({ attemptId: part.attemptId }).select("_id").lean();
      if (result) {
        await setPart(a._id, part.skill, ["IN_PROGRESS"], { status: "DONE", resultId: result._id });
        changed = true;
      }
    } else if (part.deadline && part.deadline.getTime() + PART_GRACE_MS < now) {
      // Writing/speaking not submitted in time: the part scores 0.
      await setPart(a._id, part.skill, ["IN_PROGRESS"], { status: "EXPIRED" });
      changed = true;
    }
  }

  const fresh = changed ? ((await BundleAttempt.findById(a._id).lean<AttemptDoc>()) ?? a) : a;
  if (fresh.parts.every((p) => p.status === "DONE" || p.status === "EXPIRED")) {
    const summary = await buildSummary(b, fresh);
    await BundleAttempt.updateOne({ _id: fresh._id, status: "IN_PROGRESS" }, { $set: { status: "SUBMITTED", summary } });
    return { ...fresh, status: "SUBMITTED", summary };
  }
  return fresh;
}

async function buildSummary(b: BundleDoc, a: AttemptDoc): Promise<BundleSummary> {
  const ids = a.parts.map((p) => p.resultId).filter((id): id is Types.ObjectId => !!id);
  const results = await Result.find({ _id: { $in: ids } }).select("score bandScore").lean();
  const byId = new Map(results.map((r) => [String(r._id), r]));
  const scores: PartScore[] = a.parts.map((p) => {
    const r = p.resultId ? byId.get(String(p.resultId)) : undefined;
    if (p.status !== "DONE" || !r) return { skill: p.skill, percent: null };
    // Speaking results are 0-100 without a band; others carry an estimated band.
    const band = p.skill === "SPEAKING" ? percentToBand(r.score) : (r.bandScore ?? null);
    return { skill: p.skill, percent: r.score, band };
  });
  return summarizeBundle(b.type, scores);
}

export type BundleRunView = {
  attemptId: string;
  status: "IN_PROGRESS" | "SUBMITTED";
  bundle: BundleInfo;
  parts: (BundlePartInfo & { status: PartDoc["status"]; deadline: string | null; next: boolean })[];
  summary: BundleSummary | null;
  serverNow: string;
};

/** Attempt overview for the run page (reconciled). Null when it isn't the learner's. */
export async function getBundleRun(userId: string, attemptId: string): Promise<BundleRunView | null> {
  await connection();
  await connectDB();
  const a = await loadOwnAttempt(userId, attemptId);
  if (!a) return null;
  const b = await loadBundle(a.bundleId);
  if (!b) return null;
  const current = await reconcile(userId, a, b);
  const info = await describe(b);
  const nextSkill = current.parts.find((p) => p.status === "NOT_STARTED" || p.status === "IN_PROGRESS")?.skill;
  return {
    attemptId: String(current._id),
    status: current.status,
    bundle: info,
    parts: info.parts.map((p) => {
      const part = current.parts.find((x) => x.skill === p.skill)!;
      return { ...p, status: part.status, deadline: part.deadline?.toISOString() ?? null, next: part.skill === nextSkill };
    }),
    summary: current.summary ?? null,
    serverNow: new Date().toISOString(),
  };
}

/**
 * Start (or continue) the next part. Parts run in order; returns where to go.
 */
export async function startPart(userId: string, attemptId: string, skill: BundleSkill): Promise<string> {
  await connectDB();
  const a = await loadOwnAttempt(userId, attemptId);
  if (!a) throw new BundleError(404, "Không tìm thấy bài làm.");
  const b = await loadBundle(a.bundleId);
  if (!b) throw new BundleError(404, "Không tìm thấy bài thi.");
  const current = await reconcile(userId, a, b);
  if (current.status !== "IN_PROGRESS") throw new BundleError(409, "Bài thi đã kết thúc.");

  const next = current.parts.find((p) => p.status === "NOT_STARTED" || p.status === "IN_PROGRESS");
  if (!next || next.skill !== skill) throw new BundleError(409, "Hãy làm các phần theo thứ tự Nghe → Đọc → Viết → Nói.");

  if (skill === "LISTENING" || skill === "READING") {
    const examId = String(skill === "LISTENING" ? b.listeningExamId : b.readingExamId);
    if (next.status === "NOT_STARTED") {
      const take = await startAttempt(userId, examId);
      await setPart(current._id, skill, ["NOT_STARTED"], {
        status: "IN_PROGRESS",
        attemptId: new Types.ObjectId(take.attemptId),
        startedAt: new Date(),
        deadline: new Date(take.deadline),
      });
    }
    return `/exams/${examId}/take?bundle=${current._id}`;
  }

  if (next.status === "NOT_STARTED") {
    const minutes = skill === "WRITING" ? b.writingMin : b.speakingMin;
    const startedAt = new Date();
    await setPart(current._id, skill, ["NOT_STARTED"], {
      status: "IN_PROGRESS",
      startedAt,
      deadline: new Date(startedAt.getTime() + minutes * 60_000),
    });
  }
  return `/exams/bundles/run/${current._id}/${skill.toLowerCase()}`;
}

export type PartContext = {
  attemptId: Types.ObjectId;
  bundle: BundleDoc;
  part: PartDoc;
  /** Writing prompt / speaking topic id the submission must be for. */
  refId: string;
};

/** The in-progress writing/speaking part a submission belongs to; throws if it can't accept answers. */
export async function requireOpenPart(userId: string, attemptId: string, skill: "WRITING" | "SPEAKING"): Promise<PartContext> {
  await connectDB();
  const a = await loadOwnAttempt(userId, attemptId);
  if (!a || a.status !== "IN_PROGRESS") throw new BundleError(404, "Không tìm thấy bài thi đang làm.");
  const part = a.parts.find((p) => p.skill === skill);
  if (!part || part.status !== "IN_PROGRESS" || !part.deadline) throw new BundleError(409, "Phần thi này chưa bắt đầu hoặc đã kết thúc.");
  if (part.deadline.getTime() + PART_GRACE_MS < Date.now()) throw new BundleError(409, "Đã hết giờ làm phần này.");
  const b = await loadBundle(a.bundleId);
  if (!b) throw new BundleError(404, "Không tìm thấy bài thi.");
  return { attemptId: a._id, bundle: b, part, refId: String(skill === "WRITING" ? b.writingPromptId : b.speakingTopicId) };
}

/** Mark a writing/speaking part done and finalise the test if it was the last part. */
export async function completePart(userId: string, ctx: PartContext, resultId: string) {
  await setPart(ctx.attemptId, ctx.part.skill, ["IN_PROGRESS"], { status: "DONE", resultId: new Types.ObjectId(resultId) });
  const a = await BundleAttempt.findById(ctx.attemptId).lean<AttemptDoc>();
  if (a) await reconcile(userId, a, ctx.bundle);
}

/** Autosave the writing draft for an open part. */
export async function saveDraft(userId: string, attemptId: string, text: string) {
  const ctx = await requireOpenPart(userId, attemptId, "WRITING");
  await setPart(ctx.attemptId, "WRITING", ["IN_PROGRESS"], { draft: text });
}

/** Validate that ?bundle=<attemptId> on an exam take page belongs to this learner and exam. */
export async function bundleForExamAttempt(userId: string, attemptId: string, examId: string): Promise<string | null> {
  if (!isValidObjectId(attemptId)) return null;
  await connectDB();
  const a = await loadOwnAttempt(userId, attemptId);
  if (!a) return null;
  const b = await loadBundle(a.bundleId);
  if (!b) return null;
  return String(b.listeningExamId) === examId || String(b.readingExamId) === examId ? String(a._id) : null;
}

/** Writing part data for its page (prompt id, deadline and saved draft). */
export async function getWritingPart(userId: string, attemptId: string) {
  await connection();
  const run = await getBundleRun(userId, attemptId);
  if (!run) return null;
  const a = await loadOwnAttempt(userId, attemptId);
  const part = a?.parts.find((p) => p.skill === "WRITING");
  return { run, draft: part?.draft ?? "" };
}
