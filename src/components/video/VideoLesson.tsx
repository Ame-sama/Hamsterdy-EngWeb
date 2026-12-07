"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Cue, VideoSource } from "@/lib/courses";
import { WordLookupProvider } from "@/components/dictionary/WordLookupProvider";
import { CC_LABEL, CC_MODES, findCueIndex, type CcMode } from "@/components/video/cues";
import { SubtitleOverlay } from "@/components/video/SubtitleOverlay";
import { TranscriptPanel } from "@/components/video/TranscriptPanel";
import { VideoPlayer, type PlayerHandle } from "@/components/video/VideoPlayer";

const CC_STORAGE_KEY = "engweb.ccMode";
const WATCH_REPORT_SEC = 60;

/** Track the active cue with requestAnimationFrame while playing (timeupdate is too coarse). */
function useActiveCue(player: React.RefObject<PlayerHandle | null>, cues: Cue[], playing: boolean) {
  const [index, setIndex] = useState(-1);

  const sync = useCallback(() => {
    const t = player.current?.getTimeMs() ?? 0;
    const next = findCueIndex(cues, t);
    setIndex((prev) => (prev === next ? prev : next));
  }, [player, cues]);

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function loop() {
      sync();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, sync]);

  return [index, sync] as const;
}

/** Report one minute of watch time per 60 seconds of actual playback. */
function useWatchTracker(playing: boolean) {
  const seconds = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      seconds.current += 1;
      if (seconds.current >= WATCH_REPORT_SEC) {
        seconds.current = 0;
        void fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "WATCH", minutes: 1 }),
          keepalive: true,
        }).catch(() => {});
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [playing]);
}

// CC mode persisted per viewer; useSyncExternalStore keeps SSR ("BOTH") and
// the saved client value hydration-safe.
let memoryCcMode: CcMode = "BOTH";
const ccListeners = new Set<() => void>();

function readCcMode(): CcMode {
  try {
    const saved = localStorage.getItem(CC_STORAGE_KEY) as CcMode | null;
    if (saved && CC_MODES.includes(saved)) return saved;
  } catch {}
  return memoryCcMode;
}

function writeCcMode(mode: CcMode) {
  memoryCcMode = mode;
  try {
    localStorage.setItem(CC_STORAGE_KEY, mode);
  } catch {}
  ccListeners.forEach((l) => l());
}

function subscribeCcMode(listener: () => void) {
  ccListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    ccListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function VideoLesson({
  source,
  cues,
  lessonId,
  subtitlesLocked = false,
  audioOnly = false,
}: {
  source: VideoSource;
  cues: Cue[];
  lessonId: string;
  /** Listening practice: subtitles stay hidden until the questions are submitted (cues are not sent). */
  subtitlesLocked?: boolean;
  /** Listening practice: audio without the picture; the transcript shows below. */
  audioOnly?: boolean;
}) {
  const playerRef = useRef<PlayerHandle>(null);
  const [playing, setPlaying] = useState(false);
  const mode = useSyncExternalStore(subscribeCcMode, readCcMode, () => "BOTH" as CcMode);
  const [activeIndex, syncActive] = useActiveCue(playerRef, cues, playing);
  useWatchTracker(playing);

  function cycleMode() {
    writeCcMode(CC_MODES[(CC_MODES.indexOf(mode) + 1) % CC_MODES.length]);
  }

  function seekToCue(i: number) {
    const player = playerRef.current;
    if (!player) return;
    player.seekTo(cues[i].startMs + 1);
    player.play();
    // Update immediately even if playback hasn't resumed yet.
    requestAnimationFrame(syncActive);
  }

  return (
    // Looking up a word pauses the video.
    <WordLookupProvider lessonId={lessonId} onOpen={() => playerRef.current?.pause()}>
      <div className={audioOnly ? "grid gap-5" : "grid gap-5 lg:grid-cols-3"}>
        <div className={audioOnly ? "" : "lg:col-span-2"}>
          <VideoPlayer
            ref={playerRef}
            source={source}
            audioOnly={audioOnly}
            onPlayingChange={(p) => {
              setPlaying(p);
              if (!p) syncActive();
            }}
            overlay={subtitlesLocked ? null : <SubtitleOverlay cue={activeIndex >= 0 ? cues[activeIndex] : null} mode={mode} />}
          />
        </div>

        {/* Locked (listening before submitting): no subtitle panel at all. */}
        {!subtitlesLocked && (
          <aside className="flex h-[50vh] flex-col overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 lg:h-[min(70vh,560px)]">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2.5">
              <h2 className="text-sm font-semibold text-gray-900">Phụ đề</h2>
              <button
                type="button"
                onClick={cycleMode}
                title="Đổi chế độ phụ đề"
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold ring-1 ring-gray-300 hover:bg-gray-50"
              >
                <span className="rounded bg-gray-800 px-1 text-[10px] leading-4 text-white">CC</span>
                {CC_LABEL[mode]}
              </button>
            </div>
            <TranscriptPanel cues={cues} activeIndex={activeIndex} mode={mode} onSelect={seekToCue} />
          </aside>
        )}
      </div>
    </WordLookupProvider>
  );
}
