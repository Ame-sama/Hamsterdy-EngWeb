// Exam scoring. IELTS/TOEIC conversions use ESTIMATED reference tables (not
// official scoring); the UI labels them "Điểm ước tính". QUIZ exams only get a
// percentage. Tables come from the Setting "scoring" (editable at
// /admin/scoring), falling back to src/config/scoring.json.
import defaults from "@/config/scoring.json";
import { connectDB } from "@/lib/db";
import { scoringConfigSchema, type ScoringConfig } from "@/lib/validation/scoring";
import { Setting } from "@/models";

export type ExamType = "IELTS" | "TOEIC" | "QUIZ";
export type ExamSkill = "LISTENING" | "READING" | "GRAMMAR";
export type { ScoringConfig };

type Table = readonly (readonly number[])[];

export const SCORING_SETTING_KEY = "scoring";
export const DEFAULT_SCORING = defaults as unknown as ScoringConfig;

export type ScoreResult = {
  correct: number;
  total: number;
  /** 0–100, rounded to one decimal. */
  percent: number;
  /** Estimated IELTS band (0–9) or TOEIC section score (5–495); absent for QUIZ. */
  estimated?: { value: number; scale: "IELTS_BAND" | "TOEIC_SECTION"; max: number };
};

/** Highest row whose minimum is <= raw. Rows are [minCorrect, score]. */
export function lookup(table: Table, raw: number): number {
  let best: number | undefined;
  let bestMin = -Infinity;
  for (const [min, score] of table) {
    if (raw >= min && min > bestMin) {
      best = score;
      bestMin = min;
    }
  }
  if (best === undefined) throw new Error("Scoring table has no row for this value");
  return best;
}

/** Scale `correct` out of `total` to the official raw total (e.g. /40), rounding to nearest. */
export function scaleRaw(correct: number, total: number, rawTotal: number): number {
  if (total <= 0) return 0;
  return Math.round((Math.min(correct, total) / total) * rawTotal);
}

// Grammar has no section of its own: treat it as reading (TOEIC Part 5 is in Reading).
const section = (skill: ExamSkill) => (skill === "LISTENING" ? "listening" : "reading");

export function ieltsBand(correct: number, total: number, skill: ExamSkill, config: ScoringConfig = DEFAULT_SCORING) {
  return lookup(config.ielts[section(skill)], scaleRaw(correct, total, config.ielts.rawTotal));
}

export function toeicSectionScore(
  correct: number,
  total: number,
  skill: ExamSkill,
  config: ScoringConfig = DEFAULT_SCORING
) {
  return lookup(config.toeic[section(skill)], scaleRaw(correct, total, config.toeic.rawTotal));
}

export function scoreExam(
  input: { type: ExamType; skill: ExamSkill; correct: number; total: number },
  config: ScoringConfig = DEFAULT_SCORING
): ScoreResult {
  const { type, skill, total } = input;
  const correct = Math.max(0, Math.min(input.correct, total));
  const percent = total > 0 ? Math.round((correct / total) * 1000) / 10 : 0;
  const result: ScoreResult = { correct, total, percent };

  if (type === "IELTS") {
    result.estimated = { value: ieltsBand(correct, total, skill, config), scale: "IELTS_BAND", max: 9 };
  } else if (type === "TOEIC") {
    result.estimated = { value: toeicSectionScore(correct, total, skill, config), scale: "TOEIC_SECTION", max: 495 };
  }
  return result;
}

/**
 * Tables in effect: the Setting "scoring" if present and valid, otherwise the
 * defaults from src/config/scoring.json.
 */
export async function loadScoringConfig(): Promise<{ config: ScoringConfig; source: "setting" | "default" }> {
  await connectDB();
  const doc = await Setting.findOne({ key: SCORING_SETTING_KEY }).select("value").lean();
  if (doc) {
    const parsed = scoringConfigSchema.safeParse(doc.value);
    if (parsed.success) return { config: parsed.data, source: "setting" };
    console.warn("Invalid scoring Setting; using defaults", parsed.error.issues[0]?.message);
  }
  return { config: DEFAULT_SCORING, source: "default" };
}
