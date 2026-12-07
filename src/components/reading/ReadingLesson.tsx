"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Cue } from "@/lib/courses";
import { ClickableText } from "@/components/dictionary/ClickableText";
import { WordLookupProvider } from "@/components/dictionary/WordLookupProvider";

const FONT_SIZES = [14, 16, 18, 20, 22, 24, 28] as const;
const DEFAULT_FONT = 18;
const FONT_STORAGE_KEY = "engweb.readerFontSize";
const READ_REPORT_SEC = 60;
// Only count time while the reader has interacted recently (not an idle tab).
const IDLE_AFTER_MS = 2 * 60 * 1000;

// ---------- font size (persisted per viewer, hydration-safe) ----------

let memoryFont = DEFAULT_FONT;
const fontListeners = new Set<() => void>();

function readFont(): number {
  try {
    const saved = Number(localStorage.getItem(FONT_STORAGE_KEY));
    if ((FONT_SIZES as readonly number[]).includes(saved)) return saved;
  } catch {}
  return memoryFont;
}

function writeFont(size: number) {
  memoryFont = size;
  try {
    localStorage.setItem(FONT_STORAGE_KEY, String(size));
  } catch {}
  fontListeners.forEach((l) => l());
}

function subscribeFont(listener: () => void) {
  fontListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    fontListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// ---------- reading time ----------

/** Report one minute of reading per 60s the page is visible and in use. */
function useReadTracker() {
  const seconds = useRef(0);
  const lastActive = useRef(0);

  useEffect(() => {
    lastActive.current = Date.now();
    const markActive = () => (lastActive.current = Date.now());
    const events = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, markActive, { passive: true }));

    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActive.current > IDLE_AFTER_MS) return;
      seconds.current += 1;
      if (seconds.current >= READ_REPORT_SEC) {
        seconds.current = 0;
        void fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "READ", minutes: 1 }),
          keepalive: true,
        }).catch(() => {});
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, markActive));
    };
  }, []);
}

// ---------- component ----------

export function ReadingLesson({ cues, lessonId }: { cues: Cue[]; lessonId: string }) {
  const fontSize = useSyncExternalStore(subscribeFont, readFont, () => DEFAULT_FONT);
  const [showVi, setShowVi] = useState(true);
  const hasVi = cues.some((c) => c.vi);
  const bilingual = showVi && hasVi;
  useReadTracker();

  const step = (dir: 1 | -1) => {
    const i = FONT_SIZES.indexOf(fontSize as (typeof FONT_SIZES)[number]);
    const next = FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, (i === -1 ? 2 : i) + dir))];
    writeFont(next);
  };

  if (!cues.length) {
    return (
      <p className="rounded-2xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">
        Bài học này chưa có nội dung.
      </p>
    );
  }

  return (
    <WordLookupProvider lessonId={lessonId}>
      <div className="sticky top-14 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white/95 p-2 ring-1 ring-gray-200 backdrop-blur">
        <div role="group" aria-label="Cỡ chữ" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={fontSize <= FONT_SIZES[0]}
            aria-label="Giảm cỡ chữ"
            className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            A-
          </button>
          <span className="border-x border-gray-300 px-2 py-1.5 text-xs tabular-nums text-gray-500">{fontSize}px</span>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={fontSize >= FONT_SIZES[FONT_SIZES.length - 1]}
            aria-label="Tăng cỡ chữ"
            className="px-3 py-1.5 text-base font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            A+
          </button>
        </div>
        {hasVi && (
          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            aria-pressed={showVi}
            className="ml-auto rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
          >
            {showVi ? "Ẩn bản dịch" : "Hiện bản dịch"}
          </button>
        )}
      </div>

      <article
        className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-8"
        style={{ fontSize }}
      >
        {bilingual && (
          <div className="mb-3 hidden grid-cols-2 gap-x-10 text-xs font-semibold uppercase tracking-wide text-gray-400 md:grid">
            <span>English</span>
            <span>Tiếng Việt</span>
          </div>
        )}
        <div className="space-y-5">
          {cues.map((cue, i) => (
            <section
              key={`${cue.startMs}-${i}`}
              className={bilingual ? "grid gap-y-1.5 md:grid-cols-2 md:gap-x-10" : "mx-auto max-w-3xl"}
            >
              <p className="leading-relaxed text-gray-900">
                <ClickableText text={cue.en} />
              </p>
              {bilingual && (
                <p className="leading-relaxed text-gray-500">{cue.vi ?? ""}</p>
              )}
            </section>
          ))}
        </div>
      </article>
    </WordLookupProvider>
  );
}
