import type { Cue } from "@/lib/courses";

export type CcMode = "EN" | "VI" | "BOTH" | "OFF";

export const CC_MODES: CcMode[] = ["EN", "VI", "BOTH", "OFF"];

export const CC_LABEL: Record<CcMode, string> = {
  EN: "EN",
  VI: "VN",
  BOTH: "Song ngữ",
  OFF: "Tắt",
};

/**
 * Index of the cue playing at `timeMs`, or -1 in a gap.
 * Binary search for the last cue whose startMs <= timeMs (cues sorted by startMs).
 */
export function findCueIndex(cues: Cue[], timeMs: number): number {
  let lo = 0;
  let hi = cues.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].startMs <= timeMs) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found !== -1 && timeMs < cues[found].endMs ? found : -1;
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
