// Practice content for the five skills (10 items each), from public sources:
// VOA Learning English (public domain). Listening plays VOA's own audio file
// (the same lessons are on VOA's YouTube channel, linked as the source).
// Idempotent: upserts by title. Usage: npm run seed:content
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import mongoose, { type Types } from "mongoose";
import { connectDB } from "../src/lib/db";
import { Attempt, Course, Exam, ExamBundle, Lesson, LessonProgress, SpeakingTopic, WritingPrompt } from "../src/models";
import { GRAMMAR } from "./content/grammar";
import { LISTENING } from "./content/listening";
import { READING } from "./content/reading";
import { SPEAKING, WRITING } from "./content/tasks";
import type { Question } from "./content/types";

const SEED_DIR = path.resolve(__dirname, "../seed-data");
const upsertOpts = { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true } as const;

type Cue = { startMs: number; endMs: number; en: string };
type ListeningJson = { slug: string; title: string; level: string; page: string; youtube: string; audio: string; durationSec: number; lines: string[] };
type ReadingJson = { slug: string; title: string; level: string; page: string; paragraphs: string[] };

const readJson = <T>(dir: string, slug: string): T => JSON.parse(readFileSync(path.join(SEED_DIR, dir, `${slug}.json`), "utf8")) as T;
const norm = (s: string) => s.replace(/[’‘]/g, "'");
const withOrder = (qs: Question[]) => qs.map((q, i) => ({ order: i + 1, ...q }));

/** Spread the transcript over the audio length by word count (VOA gives no timings). */
function timedCues(lines: string[], durationSec: number): Cue[] {
  const spoken = lines.filter((l) => !/kbps \| MP3/.test(l));
  const words = spoken.map((l) => Math.max(1, l.replace(/^[^:]{1,30}:\s*/, "").split(/\s+/).length));
  const total = words.reduce((a, b) => a + b, 0);
  const span = Math.max(durationSec, 1) * 1000;
  let at = 0;
  return spoken.map((en, i) => {
    const len = Math.round((words[i] / total) * span);
    const cue = { startMs: at, endMs: at + Math.max(len, 500), en };
    at += len;
    return cue;
  });
}

/** Article paragraphs without player notes, sign-offs and credits (credited separately). */
function readingParagraphs(json: ReadingJson, drop?: RegExp, dropFrom?: RegExp): string[] {
  const out: string[] = [];
  for (const p of json.paragraphs) {
    const t = norm(p);
    if (dropFrom?.test(t)) break;
    if (/^No media source currently available$/.test(t)) continue;
    if (/for VOA Learning English\.?$|^This report was written by VOA|^Write to us/.test(t)) continue;
    if (drop?.test(t)) continue;
    out.push(p);
  }
  return out;
}

const credit = (label: string, page: string, extra = "") =>
  `Nguồn: [${label}](${page})${extra} — VOA Learning English, nội dung thuộc phạm vi công cộng (public domain).`;

async function upsertCourse(title: string, description: string, level: string) {
  return Course.findOneAndUpdate({ title }, { $set: { description, level } }, upsertOpts);
}

async function upsertLesson(courseId: Types.ObjectId, title: string, fields: Record<string, unknown>) {
  return Lesson.findOneAndUpdate({ courseId, title }, { $set: fields }, upsertOpts);
}

async function upsertExam(title: string, fields: Record<string, unknown>) {
  return Exam.findOneAndUpdate({ title }, { $set: fields }, upsertOpts);
}

export async function seedContent() {
  const listeningCourse = await upsertCourse("VOA Let's Learn English – Luyện nghe", "Hội thoại ngắn của VOA Learning English, nghe và trả lời câu hỏi.", "A2");
  const readingCourse = await upsertCourse("VOA Learning English – Đọc hiểu", "Bài đọc của VOA Learning English về văn hóa, lịch sử và từ vựng.", "B1");
  const grammarCourse = await upsertCourse("Ngữ pháp trọng tâm", "Chủ điểm ngữ pháp kèm bài đọc thêm VOA Everyday Grammar.", "B1");

  const listeningExams: Record<string, Types.ObjectId> = {};
  for (const [i, item] of LISTENING.entries()) {
    const json = readJson<ListeningJson>("listening", item.slug);
    const title = `Let's Learn English: ${json.title}`;
    const lesson = await upsertLesson(listeningCourse._id, title, {
      order: i + 1,
      lessonType: "VIDEO",
      section: "SKILLS",
      skill: "LISTENING",
      level: json.level,
      // Served by the app (scripts/fetch-voa-listening.ts --audio): VOA's own
      // domain is blocked on some networks.
      media: { kind: "FILE", url: `/audio/listening/${item.slug}.mp3` },
      cues: timedCues(json.lines, json.durationSec),
      content: `**${item.viTitle}** · ${credit("Let's Learn English", json.page, ` · [video trên YouTube](${json.youtube})`)}`,
    });
    const exam = await upsertExam(`Câu hỏi nghe: ${json.title}`, {
      lessonId: lesson._id,
      type: "QUIZ",
      skill: "LISTENING",
      level: json.level,
      durationMin: 10,
      questions: withOrder(item.questions),
    });
    listeningExams[json.level] ??= exam._id;
    listeningExams[item.slug] = exam._id;
  }

  for (const [i, item] of READING.entries()) {
    const json = readJson<ReadingJson>("reading", item.slug);
    const paragraphs = readingParagraphs(json, item.drop, item.dropFrom);
    const lesson = await upsertLesson(readingCourse._id, json.title, {
      order: i + 1,
      lessonType: "READING",
      section: "SKILLS",
      skill: "READING",
      level: item.level,
      cues: paragraphs.map((en, n) => ({ startMs: n, endMs: n + 1, en })),
      content: `**${item.viTitle}** · ${credit(json.title, json.page)}`,
    });
    await upsertExam(`Đọc hiểu: ${json.title}`, {
      lessonId: lesson._id,
      type: "QUIZ",
      skill: "READING",
      level: item.level,
      durationMin: 15,
      questions: withOrder(item.questions),
    });
  }

  for (const [i, item] of GRAMMAR.entries()) {
    const lesson = await upsertLesson(grammarCourse._id, item.title, {
      order: i + 1,
      lessonType: "GRAMMAR",
      section: "SKILLS",
      skill: "GRAMMAR",
      level: item.level,
      content: `# ${item.title}\n\n${item.content}\n\nĐọc thêm: [${item.source.title}](${item.source.url}) — VOA Learning English (Everyday Grammar, public domain).`,
    });
    await upsertExam(`Quiz: ${item.title}`, {
      lessonId: lesson._id,
      type: "QUIZ",
      skill: "GRAMMAR",
      level: item.level,
      durationMin: 10,
      questions: withOrder(item.questions),
    });
  }

  for (const { title, ...rest } of WRITING) await WritingPrompt.findOneAndUpdate({ title }, { $set: rest }, upsertOpts);
  for (const { title, ...rest } of SPEAKING) await SpeakingTopic.findOneAndUpdate({ title }, { $set: rest }, upsertOpts);

  return { listeningExams };
}

/**
 * Films (Giải trí) and listening practice are separate: the old sample linked a
 * listening exam to the "Thói quen buổi sáng" film. Points full tests at a new
 * exam, and removes the two sample films whose video file (/sample/sample.mp4)
 * was never shipped.
 */
export async function separateFilmsFromListening(replacementExamId: Types.ObjectId) {
  const old = await Exam.findOne({ title: "IELTS Listening: Thói quen buổi sáng" }).select("_id").lean();
  if (old) {
    await ExamBundle.updateMany({ listeningExamId: old._id }, { $set: { listeningExamId: replacementExamId } });
    await Attempt.deleteMany({ examId: old._id });
    await Exam.deleteOne({ _id: old._id });
  }
  const placeholders = await Lesson.find({ "media.url": "/sample/sample.mp4" }).select("_id").lean();
  const ids = placeholders.map((l) => l._id);
  if (ids.length) {
    await Exam.updateMany({ lessonId: { $in: ids } }, { $unset: { lessonId: 1 } });
    await LessonProgress.deleteMany({ lessonId: { $in: ids } });
    await Lesson.deleteMany({ _id: { $in: ids } });
  }
  const films = await Lesson.find({ section: "ENTERTAINMENT" }).select("_id").lean();
  await Exam.updateMany({ skill: "LISTENING", lessonId: { $in: films.map((f) => f._id) } }, { $unset: { lessonId: 1 } });
}

async function main() {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    console.error("Từ chối seed khi NODE_ENV=production. Dùng --force nếu chắc chắn.");
    process.exitCode = 1;
    return;
  }
  await connectDB();
  const { listeningExams } = await seedContent();
  await separateFilmsFromListening(listeningExams.B1);
  const count = async (skill: "LISTENING" | "READING" | "GRAMMAR") => Exam.countDocuments({ skill });
  console.log(
    `Xong. Đề: nghe ${await count("LISTENING")}, đọc ${await count("READING")}, ngữ pháp ${await count("GRAMMAR")}; ` +
      `đề viết ${await WritingPrompt.countDocuments()}, chủ đề nói ${await SpeakingTopic.countDocuments()}.`
  );
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error("Seed nội dung thất bại:", err instanceof Error ? err.message : err);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
