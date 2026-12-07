// Read models for the learner catalog: Giải trí (films/stories by level) and
// Kỹ năng (lessons, exams, writing prompts, speaking topics by skill + level),
// plus per-learner progress. Lesson cues are never loaded: counts/durations
// are computed in the database.
import { isValidObjectId, Types, type PipelineStage } from "mongoose";
import { connection } from "next/server";
import { parseYouTubeId } from "@/lib/courses";
import { connectDB } from "@/lib/db";
import { ACTIVITY_KINDS, vnDate, type ActivityKind } from "@/lib/goals";
import { addDailyStat } from "@/lib/stats";
import { LEVELS, type Level, type LessonSkill } from "@/lib/taxonomy";
import { Exam, Lesson, LessonProgress, Result, SpeakingTopic, WritingPrompt } from "@/models";

export type CatalogLesson = {
  id: string;
  title: string;
  lessonType: string;
  level: string | null;
  thumbnailUrl: string | null;
  cueCount: number;
  durationMin: number;
  done: boolean;
};

type LessonRow = {
  _id: Types.ObjectId;
  title: string;
  lessonType: string;
  level?: string;
  media?: { url?: string; kind?: string };
  courseThumb?: string;
  cueCount: number;
  lastEndMs: number | null;
};

async function viewedLessonIds(userId: string, lessonIds: Types.ObjectId[]): Promise<Set<string>> {
  if (!lessonIds.length) return new Set();
  const rows = await LessonProgress.find({ userId, lessonId: { $in: lessonIds } }).select("lessonId").lean();
  return new Set(rows.map((r) => String(r.lessonId)));
}

async function queryLessons(userId: string, match: Record<string, unknown>, limit?: number): Promise<CatalogLesson[]> {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const pipeline: PipelineStage[] = [
    { $match: match },
    { $sort: { level: 1, order: 1, createdAt: 1 } },
    ...(limit ? [{ $limit: limit }] : []),
    { $lookup: { from: "courses", localField: "courseId", foreignField: "_id", as: "course", pipeline: [{ $project: { thumbnailUrl: 1 } }] } },
    {
      $project: {
        title: 1,
        lessonType: 1,
        level: 1,
        media: 1,
        courseThumb: { $first: "$course.thumbnailUrl" },
        cueCount: { $size: { $ifNull: ["$cues", []] } },
        lastEndMs: { $last: "$cues.endMs" },
      },
    },
  ];
  const rows = await Lesson.aggregate<LessonRow>(pipeline);
  const viewed = await viewedLessonIds(userId, rows.map((r) => r._id));
  return rows.map((r) => {
    const yt = r.media?.kind === "YOUTUBE" && r.media.url ? parseYouTubeId(r.media.url) : null;
    return {
      id: String(r._id),
      title: r.title,
      lessonType: r.lessonType,
      level: r.level ?? null,
      thumbnailUrl: yt ? `https://i.ytimg.com/vi/${yt}/mqdefault.jpg` : (r.courseThumb ?? null),
      cueCount: r.cueCount,
      durationMin: r.lastEndMs ? Math.max(1, Math.round(r.lastEndMs / 60_000)) : 0,
      done: viewed.has(String(r._id)),
    };
  });
}

// ---------- Giải trí ----------

export type EntertainmentKind = "movies" | "stories";
export const ENTERTAINMENT_TYPE: Record<EntertainmentKind, "VIDEO" | "STORY"> = { movies: "VIDEO", stories: "STORY" };

export function listEntertainment(userId: string, kind: EntertainmentKind, level?: Level, limit?: number) {
  return queryLessons(
    userId,
    { section: "ENTERTAINMENT", lessonType: ENTERTAINMENT_TYPE[kind], ...(level ? { level } : {}) },
    limit
  );
}

// ---------- Kỹ năng ----------

export type SkillItem = {
  id: string;
  title: string;
  level: string | null;
  href: string;
  /** Short description: question count, word range, prompt excerpt... */
  meta: string;
  /** LISTENING_QUIZ: a video lesson with its listening questions underneath. */
  kind: "LESSON" | "EXAM" | "LISTENING_QUIZ" | "WRITING" | "SPEAKING";
  done: boolean;
};

type ExamItem = SkillItem & { lessonId: string | null; questionCount: number };

/** Lessons under Kỹ năng for a skill (speaking/writing tasks live elsewhere). */
export function listSkillLessons(userId: string, skill: LessonSkill, level?: Level) {
  return queryLessons(userId, { section: "SKILLS", skill, ...(level ? { level } : {}) });
}

async function doneRefIds(userId: string, kind: "EXAM" | "WRITING" | "SPEAKING", refIds: Types.ObjectId[]) {
  if (!refIds.length) return new Set<string>();
  const ids = await Result.distinct("refId", { userId, kind, refId: { $in: refIds } });
  return new Set(ids.map(String));
}

/** Multiple-choice practice exams for a skill; exams without a level appear at every level. */
export async function listSkillExams(userId: string, skill: "LISTENING" | "READING" | "GRAMMAR", level?: Level): Promise<ExamItem[]> {
  await connection();
  await connectDB();
  const exams = await Exam.aggregate<{
    _id: Types.ObjectId;
    title: string;
    level?: string;
    durationMin: number;
    questionCount: number;
    lessonId?: Types.ObjectId;
  }>([
    { $match: { skill, ...(level ? { $or: [{ level }, { level: { $exists: false } }] } : {}) } },
    { $sort: { level: 1, createdAt: 1 } },
    { $project: { title: 1, level: 1, durationMin: 1, lessonId: 1, questionCount: { $size: { $ifNull: ["$questions", []] } } } },
  ]);
  const done = await doneRefIds(userId, "EXAM", exams.map((e) => e._id));
  return exams.map((e) => ({
    id: String(e._id),
    title: e.title,
    level: e.level ?? null,
    href: `/exams/${e._id}`,
    meta: `${e.questionCount} câu · ${e.durationMin} phút`,
    kind: "EXAM",
    done: done.has(String(e._id)),
    lessonId: e.lessonId ? String(e.lessonId) : null,
    questionCount: e.questionCount,
  }));
}

const toSkillItem = (e: ExamItem): SkillItem => ({
  id: e.id,
  title: e.title,
  level: e.level,
  href: e.href,
  meta: e.meta,
  kind: e.kind,
  done: e.done,
});

function lessonItem(l: CatalogLesson): SkillItem {
  return {
    id: l.id,
    title: l.title,
    level: l.level,
    href: `/lessons/${l.id}`,
    // Skills lists only: video lessons there are audio-only listening practice.
    meta: l.lessonType === "VIDEO" ? `Bài nghe${l.durationMin ? ` · ${l.durationMin} phút` : ""}` : l.lessonType === "GRAMMAR" ? "Bài ngữ pháp" : "Bài đọc",
    kind: "LESSON",
    done: l.done,
  };
}

/**
 * Listening: an exam attached to a listening lesson is listed as that lesson
 * (one card, done once the questions are submitted). Unattached exams stay
 * separate practice cards; films under Giải trí are never merged.
 */
async function mergeListening(lessons: SkillItem[], exams: ExamItem[], level?: Level): Promise<SkillItem[]> {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  // Attached to a listening lesson of another level: listed there, with it.
  const elsewhere = level
    ? new Set(
        (
          await Lesson.find({
            _id: { $in: exams.flatMap((e) => (e.lessonId && !byId.has(e.lessonId) ? [e.lessonId] : [])) },
            section: "SKILLS",
            skill: "LISTENING",
          })
            .select("_id")
            .lean()
        ).map((l) => String(l._id))
      )
    : new Set<string>();

  const standalone: SkillItem[] = [];
  for (const e of exams) {
    const lesson = e.lessonId ? byId.get(e.lessonId) : undefined;
    if (!lesson) {
      if (!e.lessonId || !elsewhere.has(e.lessonId)) standalone.push(toSkillItem(e));
      continue;
    }
    lesson.kind = "LISTENING_QUIZ";
    lesson.meta = `${lesson.meta} · ${e.questionCount} câu hỏi`;
    lesson.done = e.done;
  }
  return [...lessons, ...standalone];
}

export async function listWritingPrompts(userId: string, level?: Level): Promise<SkillItem[]> {
  await connection();
  await connectDB();
  const rows = await WritingPrompt.find(level ? { level } : {})
    .select("title level kind minWords maxWords")
    .sort({ level: 1, title: 1 })
    .lean();
  const done = await doneRefIds(userId, "WRITING", rows.map((r) => r._id));
  const KIND: Record<string, string> = { EMAIL: "Email", ESSAY: "Bài luận", DESCRIPTION: "Mô tả" };
  return rows.map((r) => ({
    id: String(r._id),
    title: r.title,
    level: r.level,
    href: `/skills/writing/${r._id}`,
    meta: `${KIND[r.kind] ?? r.kind} · ${r.minWords}–${r.maxWords} từ`,
    kind: "WRITING",
    done: done.has(String(r._id)),
  }));
}

export async function listSpeakingTopics(userId: string, level?: Level): Promise<SkillItem[]> {
  await connection();
  await connectDB();
  const rows = await SpeakingTopic.find(level ? { level } : {}).select("title level prompt").sort({ level: 1, title: 1 }).lean();
  const done = await doneRefIds(userId, "SPEAKING", rows.map((r) => r._id));
  return rows.map((r) => ({
    id: String(r._id),
    title: r.title,
    level: r.level,
    href: `/speaking/${r._id}`,
    meta: r.prompt.length > 90 ? `${r.prompt.slice(0, 90)}…` : r.prompt,
    kind: "SPEAKING",
    done: done.has(String(r._id)),
  }));
}

/** Everything listed under one skill at one level (or all levels). */
export async function listSkillItems(userId: string, skill: LessonSkill, level?: Level): Promise<SkillItem[]> {
  const lessonsAsItems = async () => (await listSkillLessons(userId, skill, level)).map(lessonItem);
  switch (skill) {
    case "WRITING":
      return listWritingPrompts(userId, level);
    case "SPEAKING":
      return listSpeakingTopics(userId, level);
    default: {
      const [lessons, exams] = await Promise.all([lessonsAsItems(), listSkillExams(userId, skill, level)]);
      if (skill === "LISTENING") return mergeListening(lessons, exams, level);
      return [...lessons, ...exams.map(toSkillItem)];
    }
  }
}

export type SkillProgress = { done: number; total: number };

/** Done/total per level for one skill (for the level chips and skill cards). */
export async function skillProgressByLevel(userId: string, skill: LessonSkill): Promise<Record<Level | "ALL", SkillProgress>> {
  const items = await listSkillItems(userId, skill);
  const out = { ALL: { done: 0, total: 0 } } as Record<Level | "ALL", SkillProgress>;
  for (const l of LEVELS) out[l] = { done: 0, total: 0 };
  for (const item of items) {
    // Level-less exams count once, under "all levels" only.
    for (const key of item.level ? (["ALL", item.level] as const) : (["ALL"] as const)) {
      const bucket = out[key as Level | "ALL"];
      if (!bucket) continue;
      bucket.total++;
      if (item.done) bucket.done++;
    }
  }
  return out;
}

// ---------- progress ----------

/** Goal activity a lesson counts towards. */
export function lessonActivity(lesson: { section?: string | null; skill?: string | null }): ActivityKind {
  if (lesson.section === "ENTERTAINMENT") return "ENTERTAINMENT";
  return (ACTIVITY_KINDS as readonly string[]).includes(lesson.skill ?? "") ? (lesson.skill as ActivityKind) : "READING";
}

/** Record that the learner opened a lesson (marks it "đã học" in the catalog). */
export async function recordLessonView(userId: string, lessonId: string) {
  if (!isValidObjectId(lessonId)) return;
  await connectDB();
  await LessonProgress.updateOne({ userId, lessonId }, { $set: { lastViewedAt: new Date() } }, { upsert: true }).catch((err) => {
    if ((err as { code?: number }).code !== 11000) throw err; // a parallel request created it
  });
}

// Visible-tab heartbeats (one per ~30s) a lesson needs in a day before it
// counts as one lesson towards the goals: about 2 minutes of study.
export const LESSON_COUNT_PINGS = 4;

/**
 * Credit one heartbeat of study time to a lesson the learner has opened.
 * Once it reaches LESSON_COUNT_PINGS in a (VN) day, the lesson counts once
 * for that day towards the goals of its activity.
 */
export async function creditLessonTime(userId: string, lessonId: string) {
  if (!isValidObjectId(lessonId)) return;
  await connectDB();
  const today = vnDate();
  // Start a new day's tally; rows only exist for lessons the learner opened.
  await LessonProgress.updateOne(
    { userId, lessonId, activeDate: { $ne: today } },
    { $set: { activeDate: today, activePings: 0 } }
  );
  const row = await LessonProgress.findOneAndUpdate(
    { userId, lessonId, activeDate: today },
    { $inc: { activePings: 1 } },
    { returnDocument: "after" }
  )
    .select("activePings countedDate")
    .lean();
  if (!row || (row.activePings ?? 0) < LESSON_COUNT_PINGS || row.countedDate === today) return;

  // Claim today's count atomically so a lesson counts at most once per day.
  const claimed = await LessonProgress.updateOne(
    { userId, lessonId, countedDate: { $ne: today } },
    { $set: { countedDate: today } }
  );
  if (!claimed.modifiedCount) return;
  const lesson = await Lesson.findById(lessonId).select("section skill").lean();
  if (lesson) await addDailyStat(userId, `items.${lessonActivity(lesson)}`);
}
