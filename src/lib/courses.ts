// Read-only lesson data for learner pages (server only).
import { isValidObjectId } from "mongoose";
import { connection } from "next/server";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { getReadUrl } from "@/lib/storage";
import { defaultSection, defaultSkill, slugForSkill, type LessonSkill, type Section } from "@/lib/taxonomy";
import { Course, Lesson, LESSON_TYPES } from "@/models";

export type LessonType = (typeof LESSON_TYPES)[number];

/**
 * Where an old /courses/[id] link should go now: Giải trí when every lesson of
 * the course is entertainment, otherwise the skill of its first skill lesson.
 */
export async function courseRedirectTarget(id: string): Promise<string | null> {
  if (!isValidObjectId(id)) return null;
  await connection();
  await connectDB();
  if (!(await Course.exists({ _id: id }))) return null;
  const lessons = await Lesson.find({ courseId: id }).select("section skill lessonType").sort({ order: 1 }).lean();
  const skillLesson = lessons.find((l) => (l.section ?? defaultSection(l.lessonType)) === "SKILLS");
  if (!skillLesson) {
    if (lessons.some((l) => l.lessonType === "STORY") && !lessons.some((l) => l.lessonType === "VIDEO")) {
      return "/entertainment/stories";
    }
    return lessons.length ? "/entertainment" : "/skills";
  }
  return `/skills/${slugForSkill((skillLesson.skill ?? defaultSkill(skillLesson.lessonType)) as LessonSkill)}`;
}

export type Cue = { startMs: number; endMs: number; en: string; vi?: string };

// Cached per request so generateMetadata and the page share one query.
// Cues are embedded in the lesson and are loaded with it (no extra API call).
export const getLesson = cache(async (id: string) => {
  if (!isValidObjectId(id)) return null;
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const lesson = await Lesson.findById(id).lean();
  if (!lesson) return null;
  const course = await Course.findById(lesson.courseId).select("title").lean();

  return {
    id: String(lesson._id),
    title: lesson.title,
    lessonType: lesson.lessonType as LessonType,
    section: (lesson.section ?? defaultSection(lesson.lessonType)) as Section,
    skill: (lesson.skill ?? defaultSkill(lesson.lessonType)) as LessonSkill,
    level: lesson.level ?? null,
    content: lesson.content ?? "",
    media: lesson.media
      ? { url: lesson.media.url, key: lesson.media.key ?? undefined, kind: lesson.media.kind }
      : null,
    cues: (lesson.cues ?? [])
      .map((c): Cue => ({ startMs: c.startMs, endMs: c.endMs, en: c.en, ...(c.vi ? { vi: c.vi } : {}) }))
      .sort((a, b) => a.startMs - b.startMs),
    course: course ? { id: String(course._id), title: course.title } : null,
  };
});

export type VideoSource =
  | { kind: "FILE"; url: string }
  | { kind: "YOUTUBE"; videoId: string };

/** 11-char YouTube id from a watch/share/embed URL or a bare id. */
export function parseYouTubeId(input: string): string | null {
  const bare = /^[\w-]{11}$/;
  if (bare.test(input)) return input;
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      id = url.searchParams.get("v") ?? url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] ?? null;
    }
    return id && bare.test(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * Playable source for a lesson's media. Stored files (with a storage key) get a
 * 1-hour signed URL; plain URLs (e.g. /sample/...) are used as-is.
 */
export async function resolveVideoSource(
  media: { url: string; key?: string; kind: string } | null
): Promise<VideoSource | null> {
  if (!media) return null;
  if (media.kind === "YOUTUBE") {
    const videoId = parseYouTubeId(media.url);
    return videoId ? { kind: "YOUTUBE", videoId } : null;
  }
  return { kind: "FILE", url: media.key ? await getReadUrl(media.key) : media.url };
}
