export type SrtBlock = {
  startMs: number;
  endMs: number;
  text: string;
};

export type BilingualCue = {
  startMs: number;
  endMs: number;
  en: string;
  vi?: string;
};

const TIME_LINE =
  /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/;

function toMs(h: string, m: string, s: string, ms: string): number {
  return (
    Number(h) * 3_600_000 +
    Number(m) * 60_000 +
    Number(s) * 1_000 +
    Number(ms.padEnd(3, "0"))
  );
}

/**
 * Parse SubRip (.srt) text into timed blocks.
 * Tolerates BOM, CRLF, missing index lines and simple formatting tags.
 */
export function parseSrt(input: string): SrtBlock[] {
  const blocks: SrtBlock[] = [];
  const chunks = input
    .replace(/^﻿/, "")
    .replace(/\r\n?/g, "\n")
    // Blocks are separated by blank lines, which some exporters fill with spaces/tabs.
    .split(/\n[ \t]*\n\s*/);

  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => TIME_LINE.test(l));
    if (timeIdx === -1) continue;

    const m = TIME_LINE.exec(lines[timeIdx])!;
    const text = lines
      .slice(timeIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\{\\[^}]*\}/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;

    blocks.push({
      startMs: toMs(m[1], m[2], m[3], m[4]),
      endMs: toMs(m[5], m[6], m[7], m[8]),
      text,
    });
  }

  return blocks.sort((a, b) => a.startMs - b.startMs);
}

/**
 * Pair English and Vietnamese subtitles by line order. Timing comes from the
 * English track. `mismatch` is true when the two tracks have different lengths.
 */
export function mergeBilingual(
  en: SrtBlock[],
  vi: SrtBlock[]
): { cues: BilingualCue[]; mismatch: boolean } {
  const cues = en.map((block, i) => ({
    startMs: block.startMs,
    endMs: block.endMs,
    en: block.text,
    ...(vi[i] ? { vi: vi[i].text } : {}),
  }));
  return { cues, mismatch: en.length !== vi.length };
}
