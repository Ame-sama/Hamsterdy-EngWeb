// Writing skill helpers shared by the editor, the API and tests (no DB/AI).
import { z } from "zod";
import { roundOverallBand } from "@/lib/bundle-scoring";

export const WRITING_TEXT_MAX = 20_000;
export const WRITING_KIND_LABEL: Record<string, string> = { EMAIL: "Email", ESSAY: "Bài luận", DESCRIPTION: "Mô tả" };

/** Words as a learner would count them (contractions and hyphenated words count once). */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

/** Fewest words accepted for grading: half the target, never below 20. */
export function minAcceptedWords(minWords: number): number {
  return Math.max(20, Math.floor(minWords / 2));
}

/** Clamp to 0–9 and snap to the nearest half band. */
const band = z
  .number()
  .transform((n) => Math.round(Math.min(9, Math.max(0, n)) * 2) / 2);

const short = (max: number) => z.string().trim().min(1).max(max);

/** Shape the AI must return; Vietnamese comments/explanations, English corrections. */
export const writingAiSchema = z.object({
  task: band,
  coherence: band,
  vocabulary: band,
  grammar: band,
  comments: z.array(short(500)).min(1).max(8),
  corrections: z
    .array(z.object({ original: short(400), corrected: short(400), explanation: short(300) }))
    .max(12),
  vocabularyUpgrades: z
    .array(z.object({ original: short(80), suggestion: short(80), meaningVi: short(120) }))
    .max(8),
});

export type WritingAiFeedback = z.infer<typeof writingAiSchema>;
export type WritingFeedback = WritingAiFeedback & { overall: number; percent: number; wordCount: number };

/** Overall band = IELTS-style rounded average of the four criteria. */
export function finalizeWritingFeedback(ai: WritingAiFeedback, wordCount: number): WritingFeedback {
  const overall = roundOverallBand((ai.task + ai.coherence + ai.vocabulary + ai.grammar) / 4);
  return { ...ai, overall, percent: Math.round((overall / 9) * 1000) / 10, wordCount };
}

export const CRITERIA: { key: "task" | "coherence" | "vocabulary" | "grammar"; label: string }[] = [
  { key: "task", label: "Hoàn thành yêu cầu" },
  { key: "coherence", label: "Mạch lạc, liên kết" },
  { key: "vocabulary", label: "Từ vựng" },
  { key: "grammar", label: "Ngữ pháp" },
];
