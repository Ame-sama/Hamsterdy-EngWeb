import type { ExamSkill, ExamType } from "@/lib/scoring";

export const TYPE_LABEL: Record<ExamType, string> = {
  IELTS: "IELTS",
  TOEIC: "TOEIC",
  QUIZ: "Quiz",
};

export const SKILL_LABEL: Record<ExamSkill, string> = {
  LISTENING: "Nghe",
  READING: "Đọc",
  GRAMMAR: "Ngữ pháp",
};

export const OPTION_LETTERS = ["A", "B", "C", "D"];

export function estimateLabel(scale: "IELTS_BAND" | "TOEIC_SECTION", skill: ExamSkill): string {
  if (scale === "IELTS_BAND") return "Band IELTS";
  return `TOEIC ${skill === "LISTENING" ? "Listening" : "Reading"}`;
}
