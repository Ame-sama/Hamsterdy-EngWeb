// Writing prompts and full-test bundles for the admin CMS. Callers must have
// checked that the user is an ADMIN.
import { isValidObjectId } from "mongoose";
import { connection } from "next/server";
import { AdminInputError } from "@/lib/admin-courses";
import { connectDB } from "@/lib/db";
import type { BundleInput, WritingPromptInput } from "@/lib/validation/admin";
import { BundleAttempt, Exam, ExamBundle, Result, SpeakingTopic, WritingPrompt } from "@/models";

// ---------- Writing prompts ----------

export type AdminWritingRow = { id: string; title: string; level: string; kind: string; minWords: number; maxWords: number; submissions: number };

export async function listWritingPromptsAdmin(): Promise<AdminWritingRow[]> {
  await connection();
  await connectDB();
  const prompts = await WritingPrompt.find().select("title level kind minWords maxWords").sort({ level: 1, createdAt: 1 }).lean();
  const counts = await Result.aggregate<{ _id: unknown; n: number }>([
    { $match: { kind: "WRITING", refId: { $in: prompts.map((p) => p._id) } } },
    { $group: { _id: "$refId", n: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return prompts.map((p) => ({
    id: String(p._id),
    title: p.title,
    level: p.level,
    kind: p.kind,
    minWords: p.minWords,
    maxWords: p.maxWords,
    submissions: byId.get(String(p._id)) ?? 0,
  }));
}

export async function getWritingPromptAdmin(id: string): Promise<(WritingPromptInput & { id: string }) | null> {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  const p = await WritingPrompt.findById(id).select("title level kind prompt minWords maxWords sampleAnswer rubric").lean();
  if (!p) return null;
  return {
    id: String(p._id),
    title: p.title,
    level: p.level,
    kind: p.kind,
    prompt: p.prompt,
    minWords: p.minWords,
    maxWords: p.maxWords,
    sampleAnswer: p.sampleAnswer ?? "",
    rubric: p.rubric ?? "",
  };
}

/** Empty optional text is stored as absent. */
function promptUpdate(input: WritingPromptInput) {
  const { sampleAnswer, rubric, ...rest } = input;
  const $set: Record<string, unknown> = { ...rest };
  const $unset: Record<string, 1> = {};
  if (sampleAnswer) $set.sampleAnswer = sampleAnswer;
  else $unset.sampleAnswer = 1;
  if (rubric) $set.rubric = rubric;
  else $unset.rubric = 1;
  return Object.keys($unset).length ? { $set, $unset } : { $set };
}

export async function createWritingPrompt(input: WritingPromptInput): Promise<string> {
  await connectDB();
  const { sampleAnswer, rubric, ...rest } = input;
  const p = await WritingPrompt.create({ ...rest, ...(sampleAnswer ? { sampleAnswer } : {}), ...(rubric ? { rubric } : {}) });
  return String(p._id);
}

export async function updateWritingPrompt(id: string, input: WritingPromptInput) {
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy đề Viết.");
  await connectDB();
  const res = await WritingPrompt.updateOne({ _id: id }, promptUpdate(input), { runValidators: true });
  if (!res.matchedCount) throw new AdminInputError(404, "Không tìm thấy đề Viết.");
}

/** Prompts used by a bundle can't be deleted; learners' results are kept. */
export async function deleteWritingPrompt(id: string) {
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy đề Viết.");
  await connectDB();
  if (await ExamBundle.exists({ writingPromptId: id })) {
    throw new AdminInputError(409, "Đề Viết đang được dùng trong bộ đề trọn bộ. Hãy đổi đề trong bộ đề trước.");
  }
  const res = await WritingPrompt.deleteOne({ _id: id });
  if (!res.deletedCount) throw new AdminInputError(404, "Không tìm thấy đề Viết.");
}

// ---------- Bundles ----------

export type AdminBundleRow = { id: string; title: string; type: string; level: string; attempts: number };
export type BundleOption = { id: string; title: string; level?: string | null };
export type BundleOptions = { listening: BundleOption[]; reading: BundleOption[]; writing: BundleOption[]; speaking: BundleOption[] };

export async function listBundlesAdmin(): Promise<AdminBundleRow[]> {
  await connection();
  await connectDB();
  const bundles = await ExamBundle.find().select("title type level").sort({ createdAt: 1 }).lean();
  const counts = await BundleAttempt.aggregate<{ _id: unknown; n: number }>([
    { $match: { bundleId: { $in: bundles.map((b) => b._id) } } },
    { $group: { _id: "$bundleId", n: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return bundles.map((b) => ({
    id: String(b._id),
    title: b.title,
    type: b.type,
    level: b.level ?? "",
    attempts: byId.get(String(b._id)) ?? 0,
  }));
}

/** Choices for the bundle form, filtered by the skill each part needs. */
export async function bundleOptions(): Promise<BundleOptions> {
  await connection();
  await connectDB();
  const [exams, prompts, topics] = await Promise.all([
    Exam.find({ skill: { $in: ["LISTENING", "READING"] } }).select("title skill level").sort({ title: 1 }).lean(),
    WritingPrompt.find().select("title level").sort({ level: 1, title: 1 }).lean(),
    SpeakingTopic.find().select("title level").sort({ level: 1, title: 1 }).lean(),
  ]);
  const opt = (d: { _id: unknown; title: string; level?: string | null }) => ({ id: String(d._id), title: d.title, level: d.level ?? null });
  return {
    listening: exams.filter((e) => e.skill === "LISTENING").map(opt),
    reading: exams.filter((e) => e.skill === "READING").map(opt),
    writing: prompts.map(opt),
    speaking: topics.map(opt),
  };
}

export async function getBundleAdmin(id: string): Promise<(BundleInput & { id: string }) | null> {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  const b = await ExamBundle.findById(id).lean();
  if (!b) return null;
  return {
    id: String(b._id),
    title: b.title,
    type: b.type,
    level: b.level ?? "",
    listeningExamId: String(b.listeningExamId),
    readingExamId: String(b.readingExamId),
    writingPromptId: String(b.writingPromptId),
    writingMin: b.writingMin,
    speakingTopicId: String(b.speakingTopicId),
    speakingMin: b.speakingMin,
  };
}

/** All four parts must exist and the exams must match their part's skill. */
async function checkParts(input: BundleInput) {
  const [listening, reading, prompt, topic] = await Promise.all([
    Exam.findById(input.listeningExamId).select("skill").lean(),
    Exam.findById(input.readingExamId).select("skill").lean(),
    WritingPrompt.exists({ _id: input.writingPromptId }),
    SpeakingTopic.exists({ _id: input.speakingTopicId }),
  ]);
  const fieldErrors: Record<string, string> = {};
  if (listening?.skill !== "LISTENING") fieldErrors.listeningExamId = "Phần Nghe phải là một đề thi kỹ năng Nghe.";
  if (reading?.skill !== "READING") fieldErrors.readingExamId = "Phần Đọc phải là một đề thi kỹ năng Đọc.";
  if (!prompt) fieldErrors.writingPromptId = "Không tìm thấy đề Viết.";
  if (!topic) fieldErrors.speakingTopicId = "Không tìm thấy chủ đề Nói.";
  if (Object.keys(fieldErrors).length) throw Object.assign(new AdminInputError(400, Object.values(fieldErrors)[0]), { fieldErrors });
}

export async function createBundle(input: BundleInput): Promise<string> {
  await connectDB();
  await checkParts(input);
  const { level, ...rest } = input;
  const b = await ExamBundle.create({ ...rest, ...(level ? { level } : {}) });
  return String(b._id);
}

export async function updateBundle(id: string, input: BundleInput) {
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy bộ đề.");
  await connectDB();
  if (!(await ExamBundle.exists({ _id: id }))) throw new AdminInputError(404, "Không tìm thấy bộ đề.");
  await checkParts(input);
  const { level, ...rest } = input;
  await ExamBundle.updateOne(
    { _id: id },
    level ? { $set: { ...rest, level } } : { $set: rest, $unset: { level: 1 } },
    { runValidators: true }
  );
}

/** Deletes the bundle and its attempts; per-part Results stay in learners' history. */
export async function deleteBundle(id: string) {
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy bộ đề.");
  await connectDB();
  const res = await ExamBundle.deleteOne({ _id: id });
  if (!res.deletedCount) throw new AdminInputError(404, "Không tìm thấy bộ đề.");
  await BundleAttempt.deleteMany({ bundleId: id });
}
