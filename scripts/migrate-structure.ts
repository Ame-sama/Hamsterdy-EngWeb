// Backfill the Giải trí / Kỹ năng structure on existing data. Idempotent:
// only fills fields that are missing or not normalised, never overrides an
// explicit admin choice, and reports what changed. Run: npm run migrate:structure
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { defaultSection, defaultSkill, normalizeLevel } from "../src/lib/taxonomy";
import { Course, Exam, Lesson } from "../src/models";

async function main() {
  await connectDB();
  const report = { coursesNormalised: 0, coursesInvalid: [] as string[], lessonsUpdated: 0, examsNormalised: 0 };

  // 1. Course.level -> A1..C2
  const courses = await Course.find().select("title level").lean();
  const courseLevel = new Map<string, string | null>();
  const courseOps = [];
  for (const c of courses) {
    const level = normalizeLevel(c.level);
    courseLevel.set(String(c._id), level);
    if (!level) report.coursesInvalid.push(`${c.title} ("${c.level}")`);
    else if (level !== c.level) courseOps.push({ updateOne: { filter: { _id: c._id }, update: { $set: { level } } } });
  }
  if (courseOps.length) report.coursesNormalised = (await Course.bulkWrite(courseOps)).modifiedCount;

  // 2. Lesson.section / skill / level (cues are never loaded)
  const lessons = await Lesson.find().select("courseId lessonType section skill level").lean();
  const lessonOps = [];
  for (const l of lessons) {
    const set: Record<string, string> = {};
    if (!l.section) set.section = defaultSection(l.lessonType);
    if (!l.skill) set.skill = defaultSkill(l.lessonType);
    if (!l.level) {
      const level = courseLevel.get(String(l.courseId));
      if (level) set.level = level;
    }
    if (Object.keys(set).length) lessonOps.push({ updateOne: { filter: { _id: l._id }, update: { $set: set } } });
  }
  if (lessonOps.length) report.lessonsUpdated = (await Lesson.bulkWrite(lessonOps)).modifiedCount;

  // 3. Exam.level (optional) -> normalised or removed if unusable
  const exams = await Exam.find({ level: { $exists: true } }).select("level").lean();
  const examOps = [];
  for (const e of exams) {
    const level = normalizeLevel(e.level);
    if (level !== e.level) {
      examOps.push({
        updateOne: { filter: { _id: e._id }, update: level ? { $set: { level } } : { $unset: { level: 1 } } },
      });
    }
  }
  if (examOps.length) report.examsNormalised = (await Exam.bulkWrite(examOps)).modifiedCount;

  // 4. Make sure the new indexes exist.
  await Promise.all([Course.createIndexes(), Lesson.createIndexes(), Exam.createIndexes()]);

  console.log("Migration xong:");
  console.log(`  Khóa học chuẩn hoá cấp độ: ${report.coursesNormalised}`);
  console.log(`  Bài học được gán section/skill/level: ${report.lessonsUpdated}`);
  console.log(`  Đề thi chuẩn hoá cấp độ: ${report.examsNormalised}`);
  if (report.coursesInvalid.length) {
    console.warn(`  Khóa học có cấp độ không hợp lệ (cần sửa tay ở admin): ${report.coursesInvalid.join(", ")}`);
  }
}

main()
  .catch((err) => {
    console.error("Migration thất bại:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
