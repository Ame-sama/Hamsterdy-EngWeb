// Learning taxonomy shared by pages, admin forms, the migration and seed:
// CEFR levels, lesson sections (Giải trí / Kỹ năng) and skills. Pure, no DB.
import { LEVELS } from "@/lib/validation/profile";

export { LEVELS };
export type Level = (typeof LEVELS)[number];

export const LESSON_TYPES = ["VIDEO", "STORY", "READING", "GRAMMAR"] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export const SECTIONS = ["ENTERTAINMENT", "SKILLS"] as const;
export type Section = (typeof SECTIONS)[number];

/**
 * Skills a lesson can train. GRAMMAR is kept as its own group ("Nền tảng")
 * rather than folded into Reading/Writing: grammar lessons support all four
 * skills, and mixing them into Reading would blur that skill's level filter.
 */
export const LESSON_SKILLS = ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR"] as const;
export type LessonSkill = (typeof LESSON_SKILLS)[number];

export const SECTION_LABEL: Record<Section, string> = { ENTERTAINMENT: "Giải trí", SKILLS: "Kỹ năng" };

export const SKILL_LABEL: Record<LessonSkill, string> = {
  LISTENING: "Nghe",
  SPEAKING: "Nói",
  READING: "Đọc",
  WRITING: "Viết",
  GRAMMAR: "Ngữ pháp",
};

/** URL slugs for /skills/[skill]. */
export const SKILL_SLUGS: Record<string, LessonSkill> = {
  listening: "LISTENING",
  speaking: "SPEAKING",
  reading: "READING",
  writing: "WRITING",
  grammar: "GRAMMAR",
};
export const slugForSkill = (skill: LessonSkill) => skill.toLowerCase();

/** Default section: films and stories are entertainment, the rest are skill lessons. */
export function defaultSection(lessonType: string): Section {
  return lessonType === "VIDEO" || lessonType === "STORY" ? "ENTERTAINMENT" : "SKILLS";
}

/** Default skill trained by a lesson type. */
export function defaultSkill(lessonType: string): LessonSkill {
  switch (lessonType) {
    case "VIDEO":
      return "LISTENING";
    case "GRAMMAR":
      return "GRAMMAR";
    default:
      return "READING";
  }
}

/** Normalise free-form level text ("b1", " B1 ", "B1 - Intermediate") to a CEFR level, or null. */
export function normalizeLevel(raw: unknown): Level | null {
  if (typeof raw !== "string") return null;
  const m = raw.trim().toUpperCase().match(/^([ABC][12])\b/);
  return m && (LEVELS as readonly string[]).includes(m[1]) ? (m[1] as Level) : null;
}

export function isLevel(value: unknown): value is Level {
  return typeof value === "string" && (LEVELS as readonly string[]).includes(value);
}
