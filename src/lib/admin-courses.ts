// Course and lesson management for the admin CMS. Callers must have checked
// that the user is an ADMIN.
import { isValidObjectId, Types } from "mongoose";
import { connection } from "next/server";
import { parseYouTubeId } from "@/lib/courses";
import { connectDB } from "@/lib/db";
import { validateCues } from "@/lib/lesson-cues";
import type { BilingualCue } from "@/lib/srt";
import { defaultSection, defaultSkill, normalizeLevel } from "@/lib/taxonomy";
import { deleteObject, headObject } from "@/lib/storage";
import type { CourseInput, LessonInput } from "@/lib/validation/admin";
import { Course, Exam, Lesson, Result } from "@/models";

export type AdminCourseRow = {
  id: string;
  title: string;
  level: string;
  lessonCount: number;
  updatedAt: string;
};

export type AdminLessonRow = {
  id: string;
  title: string;
  lessonType: string;
  order: number;
  cueCount: number;
  hasMedia: boolean;
};

export async function listCoursesAdmin(): Promise<AdminCourseRow[]> {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const [courses, counts] = await Promise.all([
    Course.find().select("title level updatedAt").sort({ createdAt: 1 }).lean(),
    Lesson.aggregate<{ _id: Types.ObjectId; count: number }>([{ $group: { _id: "$courseId", count: { $sum: 1 } } }]),
  ]);
  const byCourse = new Map(counts.map((c) => [String(c._id), c.count]));
  return courses.map((c) => ({
    id: String(c._id),
    title: c.title,
    level: c.level,
    lessonCount: byCourse.get(String(c._id)) ?? 0,
    updatedAt: c.updatedAt.toISOString(),
  }));
}

export async function getCourseAdmin(id: string) {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  const course = await Course.findById(id).select("title description level").lean();
  if (!course) return null;
  // Cue arrays can be large: count them in the database instead of loading them.
  const lessons = await Lesson.aggregate<{
    _id: Types.ObjectId;
    title: string;
    lessonType: string;
    order: number;
    cueCount: number;
    hasMedia: boolean;
  }>([
    { $match: { courseId: course._id } },
    { $sort: { order: 1, createdAt: 1 } },
    {
      $project: {
        title: 1,
        lessonType: 1,
        order: 1,
        cueCount: { $size: { $ifNull: ["$cues", []] } },
        hasMedia: { $gt: ["$media.url", null] },
      },
    },
  ]);
  return {
    id: String(course._id),
    title: course.title,
    description: course.description ?? "",
    level: course.level,
    lessons: lessons.map(
      (l): AdminLessonRow => ({
        id: String(l._id),
        title: l.title,
        lessonType: l.lessonType,
        order: l.order,
        cueCount: l.cueCount,
        hasMedia: !!l.hasMedia,
      })
    ),
  };
}

export async function getLessonAdmin(id: string) {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  // Count cues in the database and only bring back the first few for preview.
  const [lesson] = await Lesson.aggregate([
    { $match: { _id: new Types.ObjectId(id) } },
    {
      $project: {
        courseId: 1,
        title: 1,
        lessonType: 1,
        order: 1,
        content: 1,
        section: 1,
        skill: 1,
        level: 1,
        media: 1,
        cueCount: { $size: { $ifNull: ["$cues", []] } },
        firstCues: { $slice: [{ $ifNull: ["$cues", []] }, 5] },
      },
    },
  ]);
  if (!lesson) return null;
  const course = await Course.findById(lesson.courseId).select("title level").lean();
  return {
    id: String(lesson._id),
    courseId: String(lesson.courseId),
    courseTitle: course?.title ?? "",
    title: lesson.title as string,
    lessonType: lesson.lessonType as string,
    order: lesson.order as number,
    content: (lesson.content as string | undefined) ?? "",
    section: (lesson.section as string | undefined) ?? defaultSection(lesson.lessonType as string),
    skill: (lesson.skill as string | undefined) ?? defaultSkill(lesson.lessonType as string),
    level: (lesson.level as string | undefined) ?? normalizeLevel(course?.level) ?? "A1",
    media: lesson.media
      ? {
          kind: lesson.media.kind as "FILE" | "YOUTUBE",
          url: lesson.media.url as string,
          key: (lesson.media.key as string | undefined) ?? undefined,
        }
      : null,
    cueCount: lesson.cueCount as number,
    firstCues: (lesson.firstCues as { startMs: number; endMs: number; en: string; vi?: string }[]).map((c) => ({
      startMs: c.startMs,
      endMs: c.endMs,
      en: c.en,
      ...(c.vi ? { vi: c.vi } : {}),
    })),
  };
}

export async function createCourse(input: CourseInput) {
  await connectDB();
  const course = await Course.create(input);
  return String(course._id);
}

export async function updateCourse(id: string, input: CourseInput): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const before = await Course.findOneAndUpdate({ _id: id }, { $set: input }, { runValidators: true })
    .select("level")
    .lean();
  if (!before) return false;
  // Lessons copy the course level; keep the ones that still follow it in sync
  // (lessons an admin set to a different level are left alone).
  if (before.level !== input.level) {
    await Lesson.updateMany({ courseId: id, level: { $in: [before.level, null] } }, { $set: { level: input.level } });
  }
  return true;
}

export async function createLesson(courseId: string, input: LessonInput): Promise<string | null> {
  if (!isValidObjectId(courseId)) return null;
  await connectDB();
  if (!(await Course.exists({ _id: courseId }))) return null;
  const lesson = await Lesson.create({ ...input, courseId });
  return String(lesson._id);
}

/** Updates the editable fields only; media and cues are left untouched. */
export async function updateLesson(id: string, input: LessonInput): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const res = await Lesson.updateOne({ _id: id }, { $set: input }, { runValidators: true });
  return res.matchedCount > 0;
}

/** Results recorded for exams attached to these lessons. */
async function countResultsForLessons(lessonIds: Types.ObjectId[]): Promise<number> {
  if (!lessonIds.length) return 0;
  const exams = await Exam.find({ lessonId: { $in: lessonIds } }).select("_id").lean();
  if (!exams.length) return 0;
  return Result.countDocuments({ kind: "EXAM", refId: { $in: exams.map((e) => e._id) } });
}

export async function lessonImpact(id: string): Promise<{ resultCount: number } | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const lesson = await Lesson.findById(id).select("_id").lean();
  if (!lesson) return null;
  return { resultCount: await countResultsForLessons([lesson._id]) };
}

export async function courseImpact(id: string): Promise<{ resultCount: number; lessonCount: number } | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  if (!(await Course.exists({ _id: id }))) return null;
  const lessons = await Lesson.find({ courseId: id }).select("_id").lean();
  return {
    lessonCount: lessons.length,
    resultCount: await countResultsForLessons(lessons.map((l) => l._id)),
  };
}

/**
 * Delete lessons. Linked exams (and their results) are kept but detached from
 * the lesson, so learners' exam history stays readable.
 */
async function deleteLessonsById(ids: Types.ObjectId[]) {
  if (!ids.length) return;
  const media = await Lesson.find({ _id: { $in: ids }, "media.key": { $exists: true } }).select("media.key").lean();
  await Exam.updateMany({ lessonId: { $in: ids } }, { $unset: { lessonId: 1 } });
  await Lesson.deleteMany({ _id: { $in: ids } });
  // Uploaded files of the deleted lessons are no longer referenced anywhere.
  await Promise.all(media.map((l) => (MEDIA_KEY_RE.test(l.media?.key ?? "") ? deleteOldFile(l.media?.key) : null)));
}

export async function deleteLesson(id: string): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const lesson = await Lesson.findById(id).select("_id").lean();
  if (!lesson) return false;
  await deleteLessonsById([lesson._id]);
  return true;
}

/** Delete a course together with its lessons. */
export async function deleteCourse(id: string): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  if (!(await Course.exists({ _id: id }))) return false;
  const lessons = await Lesson.find({ courseId: id }).select("_id").lean();
  await deleteLessonsById(lessons.map((l) => l._id));
  await Course.deleteOne({ _id: id });
  return true;
}

// ---------- media & cues ----------

/** Keys issued by /api/uploads/sign for lesson media. */
const MEDIA_KEY_RE = /^(videos|audio)\/[0-9a-f]{24}\/[0-9a-f-]{36}\.(mp4|webm|mp3)$/;
const MEDIA_CONTENT_TYPES = new Set(["video/mp4", "video/webm", "audio/mpeg"]);
export const MEDIA_MAX_BYTES = 500 * 1024 * 1024;

export class AdminInputError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/** Remove the previous uploaded file once the lesson no longer points to it. */
async function deleteOldFile(oldKey: string | undefined | null, newKey?: string) {
  if (!oldKey || oldKey === newKey) return;
  try {
    await deleteObject(oldKey);
  } catch (err) {
    console.warn("old media delete failed", oldKey, err);
  }
}

async function findLessonMedia(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  return Lesson.findById(id).select("media").lean();
}

/** Point the lesson at an uploaded file after checking it really is in storage. */
export async function setLessonMediaFile(id: string, key: string) {
  if (!MEDIA_KEY_RE.test(key)) throw new AdminInputError(400, "Khóa file không hợp lệ.");
  const lesson = await findLessonMedia(id);
  if (!lesson) throw new AdminInputError(404, "Không tìm thấy bài học.");

  const object = await headObject(key);
  if (!object) throw new AdminInputError(400, "Chưa tìm thấy file trên kho lưu trữ. Vui lòng tải lên lại.");
  if (object.size > MEDIA_MAX_BYTES) throw new AdminInputError(400, "File tối đa 500MB.");
  if (!MEDIA_CONTENT_TYPES.has(object.contentType ?? "")) {
    throw new AdminInputError(400, "Chỉ hỗ trợ MP4, MP3 hoặc WEBM.");
  }

  // The bucket is private; the page signs a read URL from the key on each view.
  await Lesson.updateOne({ _id: lesson._id }, { $set: { media: { url: key, key, kind: "FILE" } } });
  await deleteOldFile(lesson.media?.key, key);
}

export async function setLessonMediaYouTube(id: string, url: string) {
  const videoId = parseYouTubeId(url.trim());
  if (!videoId) throw new AdminInputError(400, "Link YouTube không hợp lệ.");
  const lesson = await findLessonMedia(id);
  if (!lesson) throw new AdminInputError(404, "Không tìm thấy bài học.");

  await Lesson.updateOne(
    { _id: lesson._id },
    { $set: { media: { url: `https://www.youtube.com/watch?v=${videoId}`, kind: "YOUTUBE" } } }
  );
  await deleteOldFile(lesson.media?.key);
}

export async function clearLessonMedia(id: string) {
  const lesson = await findLessonMedia(id);
  if (!lesson) throw new AdminInputError(404, "Không tìm thấy bài học.");
  await Lesson.updateOne({ _id: lesson._id }, { $unset: { media: 1 } });
  await deleteOldFile(lesson.media?.key);
}

/** Replace all cues with a single $set (no transaction needed). */
export async function replaceLessonCues(id: string, cues: BilingualCue[]) {
  const problem = validateCues(cues);
  if (problem) throw new AdminInputError(400, problem);
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy bài học.");
  await connectDB();
  const res = await Lesson.updateOne({ _id: id }, { $set: { cues } }, { runValidators: true });
  if (!res.matchedCount) throw new AdminInputError(404, "Không tìm thấy bài học.");
}
