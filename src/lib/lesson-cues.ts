// Build lesson cues from uploaded subtitles or pasted text. Pure functions, so
// the admin UI can preview with the same code the server uses to save.
import { mergeBilingual, parseSrt, type BilingualCue } from "@/lib/srt";

/** Must match MAX_CUES in src/models/Lesson.ts. */
export const CUE_LIMIT = 2000;
export const SRT_MAX_BYTES = 2 * 1024 * 1024;
export const TEXT_MAX_CHARS = 200_000;
const CUE_TEXT_MAX = 2000;

export type CueBuild = {
  cues: BilingualCue[];
  enCount: number;
  viCount: number;
  /** EN and VI have a different number of lines/paragraphs. */
  mismatch: boolean;
};

export function buildCuesFromSrt(enSrt: string, viSrt?: string): CueBuild {
  const en = parseSrt(enSrt);
  const vi = viSrt ? parseSrt(viSrt) : [];
  const { cues } = mergeBilingual(en, vi);
  return { cues, enCount: en.length, viCount: vi.length, mismatch: !!viSrt && en.length !== vi.length };
}

function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/**
 * One cue per paragraph (blank-line separated). Timings are estimated at
 * ~150 words per minute so readers keep a natural order.
 */
export function buildCuesFromParagraphs(enText: string, viText?: string): CueBuild {
  const en = splitParagraphs(enText);
  const vi = viText ? splitParagraphs(viText) : [];
  let cursor = 0;
  const cues = en.map((text, i) => {
    const duration = Math.max(2000, Math.round((text.split(" ").length / 150) * 60_000));
    const cue: BilingualCue = { startMs: cursor, endMs: cursor + duration, en: text, ...(vi[i] ? { vi: vi[i] } : {}) };
    cursor += duration;
    return cue;
  });
  return { cues, enCount: en.length, viCount: vi.length, mismatch: !!viText?.trim() && en.length !== vi.length };
}

/** Reason the cues can't be saved, or null if they're fine. */
export function validateCues(cues: BilingualCue[]): string | null {
  if (!cues.length) return "Không tìm thấy phụ đề/đoạn văn tiếng Anh hợp lệ.";
  if (cues.length > CUE_LIMIT) return `Quá nhiều cue (${cues.length}); tối đa ${CUE_LIMIT}.`;
  if (cues.some((c) => c.en.length > CUE_TEXT_MAX || (c.vi?.length ?? 0) > CUE_TEXT_MAX)) {
    return `Mỗi cue tối đa ${CUE_TEXT_MAX} ký tự.`;
  }
  if (cues.some((c) => c.endMs < c.startMs)) return "Có cue có thời gian kết thúc trước thời gian bắt đầu.";
  return null;
}
