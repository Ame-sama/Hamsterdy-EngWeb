// Combine the four parts of a full exam (Nghe → Đọc → Viết → Nói) into one
// result. All band values are ESTIMATES (UI label: "Điểm ước tính"). Pure.

export const BUNDLE_SKILLS = ["LISTENING", "READING", "WRITING", "SPEAKING"] as const;
export type BundleSkill = (typeof BUNDLE_SKILLS)[number];
export type BundleType = "IELTS" | "QUIZ";

export type PartScore = {
  skill: BundleSkill;
  /** 0–100; null when the part was never completed (counts as 0). */
  percent: number | null;
  /** Estimated band 0–9 when known (IELTS listening/reading tables, AI writing band). */
  band?: number | null;
};

export type BundleSummary = {
  parts: { skill: BundleSkill; percent: number; band: number | null; completed: boolean }[];
  overallPercent: number;
  /** Estimated overall band (IELTS bundles only). */
  overallBand: number | null;
};

/** Map a 0–100 score to a 0–9 band in 0.5 steps (used when a part only has a percentage). */
export function percentToBand(percent: number): number {
  const p = Math.min(100, Math.max(0, percent));
  return Math.round((p / 100) * 9 * 2) / 2;
}

/**
 * IELTS overall rounding: an average ending in .25 rounds up to .5, one ending
 * in .75 rounds up to the next whole band; anything else rounds down.
 */
export function roundOverallBand(average: number): number {
  const whole = Math.floor(average);
  const fraction = average - whole;
  if (fraction < 0.25 - 1e-9) return whole;
  if (fraction < 0.75 - 1e-9) return whole + 0.5;
  return whole + 1;
}

export function summarizeBundle(type: BundleType, scores: PartScore[]): BundleSummary {
  const parts = BUNDLE_SKILLS.map((skill) => {
    const s = scores.find((p) => p.skill === skill);
    const completed = !!s && s.percent !== null;
    const percent = completed ? Math.min(100, Math.max(0, s!.percent!)) : 0;
    const band =
      type === "IELTS" ? (completed ? (s!.band ?? percentToBand(percent)) : 0) : null;
    return { skill, percent, band, completed };
  });
  const overallPercent = Math.round((parts.reduce((sum, p) => sum + p.percent, 0) / parts.length) * 10) / 10;
  const overallBand =
    type === "IELTS" ? roundOverallBand(parts.reduce((sum, p) => sum + (p.band ?? 0), 0) / parts.length) : null;
  return { parts, overallPercent, overallBand };
}
