"use client";

import { useEffect, useRef } from "react";
import type { Cue } from "@/lib/courses";
import { ClickableText } from "@/components/dictionary/ClickableText";
import { formatTime, type CcMode } from "@/components/video/cues";

// After the user scrolls the list themselves, leave it alone for this long.
const USER_SCROLL_PAUSE_MS = 4000;

type Props = {
  cues: Cue[];
  activeIndex: number;
  mode: CcMode;
  onSelect: (index: number) => void;
};

export function TranscriptPanel({ cues, activeIndex, mode, onSelect }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const userScrollUntil = useRef(0);
  const autoScrolling = useRef(false);

  // Keep the active cue in view, unless the user is browsing the list.
  useEffect(() => {
    const list = listRef.current;
    if (!list || activeIndex < 0 || Date.now() < userScrollUntil.current) return;
    const item = list.children[activeIndex] as HTMLElement | undefined;
    if (!item) return;
    const target = item.offsetTop - list.clientHeight / 2 + item.clientHeight / 2;
    autoScrolling.current = true;
    list.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
    // Smooth scroll emits scroll events for a while; ignore them.
    const t = setTimeout(() => (autoScrolling.current = false), 600);
    return () => clearTimeout(t);
  }, [activeIndex]);

  const markUserScroll = () => {
    userScrollUntil.current = Date.now() + USER_SCROLL_PAUSE_MS;
  };

  if (!cues.length) {
    return <p className="p-4 text-sm text-gray-500">Bài học này chưa có phụ đề.</p>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {mode === "OFF" && (
        <p className="border-b border-gray-100 px-4 py-2 text-xs text-gray-500">
          Phụ đề đang tắt. Bấm CC để bật lại.
        </p>
      )}
      <ol
        ref={listRef}
        onWheel={markUserScroll}
        onTouchMove={markUserScroll}
        onScroll={() => {
          if (!autoScrolling.current) markUserScroll();
        }}
        className="relative min-h-0 flex-1 space-y-1 overflow-y-auto p-2"
      >
        {cues.map((cue, i) => {
          const active = i === activeIndex;
          return (
            <li key={`${cue.startMs}-${i}`}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "true" : undefined}
                className={`flex w-full gap-3 rounded-lg px-3 py-2 text-left transition ${
                  active ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-gray-50"
                }`}
              >
                <span className="mt-0.5 w-10 shrink-0 font-mono text-xs text-gray-400">
                  {formatTime(cue.startMs)}
                </span>
                {mode === "OFF" ? (
                  <span className="text-sm text-gray-300">•••</span>
                ) : (
                  <span className="min-w-0">
                    {(mode === "EN" || mode === "BOTH") && (
                      <span className={`block text-sm ${active ? "font-medium text-gray-900" : "text-gray-800"}`}>
                        <ClickableText text={cue.en} />
                      </span>
                    )}
                    {(mode === "VI" || mode === "BOTH") && cue.vi && (
                      <span className={`block text-sm ${mode === "BOTH" ? "text-gray-500" : "text-gray-800"}`}>
                        {cue.vi}
                      </span>
                    )}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
