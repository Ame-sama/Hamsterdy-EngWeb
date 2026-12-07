"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { highlightParts, posAbbr, type WordEntry } from "@/lib/word-entry";
import type { LookupTarget } from "@/components/dictionary/WordLookupProvider";
import { SaveToDeck } from "@/components/dictionary/SaveToDeck";

const POPUP_WIDTH = 400;
const MOBILE_QUERY = "(max-width: 639px)";

function subscribeMobile(cb: () => void) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; entry: WordEntry };

type Props = {
  target: LookupTarget;
  cache: Map<string, WordEntry>;
  lessonId?: string;
  onClose: () => void;
};

export function WordPopup({ target, cache, lessonId, onClose }: Props) {
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false
  );
  const cacheKey = target.word.toLowerCase();
  const [state, setState] = useState<State>(() => {
    const cached = cache.get(cacheKey);
    return cached ? { status: "ready", entry: cached } : { status: "loading" };
  });
  const [attempt, setAttempt] = useState(0);
  const [report, setReport] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Fetch the entry (skipped when cached).
  useEffect(() => {
    if (cache.has(cacheKey)) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ word: target.word });
    fetch(`/api/dictionary?${params}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Không tra được từ này.");
        cache.set(cacheKey, data.entry);
        setState({ status: "ready", entry: data.entry });
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: err.message || "Không tra được từ này." });
      });
    return () => controller.abort();
  }, [cache, cacheKey, target.word, attempt]);

  // Desktop: place next to the word, flipping above when there's no room below.
  useLayoutEffect(() => {
    if (isMobile || !popupRef.current) return;
    const { rect } = target;
    const h = popupRef.current.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - POPUP_WIDTH / 2), vw - POPUP_WIDTH - 8);
    let top = rect.bottom + 8;
    if (top + h > vh - 8) top = Math.max(8, rect.top - h - 8);
    setPos({ top, left });
  }, [isMobile, target, state.status]);

  // Close on Escape, outside click, page scroll or resize.
  useEffect(() => {
    const inside = (e: Event) => popupRef.current?.contains(e.target as Node);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => !inside(e) && onClose();
    const onScroll = (e: Event) => !isMobile && !inside(e) && onClose();
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose, isMobile]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((a) => a + 1);
  }, []);

  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  function speak(text: string, lang: "en-US") {
    if (!canSpeak) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }


  async function sendReport(headword: string) {
    setReport("sending");
    try {
      const res = await fetch("/api/dictionary/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headword }),
      });
      setReport(res.ok ? "sent" : "error");
    } catch {
      setReport("error");
    }
  }

  const body = (
    <div className="space-y-3">
      {state.status === "loading" && (
        <div aria-busy="true" aria-label="Đang tra từ" className="space-y-3">
          <div className="h-6 w-32 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200" />
        </div>
      )}

      {state.status === "error" && (
        <div role="alert" className="space-y-2">
          <p className="font-semibold text-gray-900">{target.word}</p>
          <p className="text-sm text-red-600">{state.message}</p>
          <button type="button" onClick={retry} className="text-sm font-medium text-blue-600 hover:underline">
            Thử lại
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <div className="flex items-center gap-2">
            <p className="text-xl font-semibold text-gray-900">{state.entry.headword}</p>
            {state.entry.ipa && (
              <span className="text-sm text-gray-500">
                US <span className="font-mono">{state.entry.ipa}</span>
              </span>
            )}
            {canSpeak && <SpeakButton label="Nghe phát âm" onClick={() => speak(state.entry.headword, "en-US")} />}
          </div>
          {state.entry.lemma !== state.entry.headword && <p className="-mt-2 text-xs text-gray-500">Dạng gốc: {state.entry.lemma}</p>}

          {state.entry.senses.length === 0 ? (
            <p className="text-sm text-gray-400">Chưa có nghĩa cho từ này.</p>
          ) : (
            <ol className="space-y-3">
              {state.entry.senses.map((s, i) => (
                <li key={i} className="space-y-1">
                  <p className="text-sm">
                    {s.pos && <span className="mr-1.5 text-gray-500">{posAbbr(s.pos)}</span>}
                    <span className="font-semibold text-gray-900">{s.meaningVi}</span>
                  </p>
                  {s.definitionEn && <p className="text-xs text-gray-500">{s.definitionEn}</p>}
                  {s.examples.map((ex, k) => (
                    <p key={k} className="text-sm leading-6 text-gray-700">
                      {highlightParts(ex.en, [state.entry.headword, state.entry.lemma, target.word]).map(([t, hit], j) =>
                        hit ? (
                          <span key={j} className="font-medium text-pink-600">
                            {t}
                          </span>
                        ) : (
                          <span key={j}>{t}</span>
                        )
                      )}
                      {ex.vi && <span className="text-gray-500"> {ex.vi}</span>}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          )}

          <SaveToDeck headword={state.entry.headword} sentence={target.sentence} lessonId={lessonId} />

          <div className="flex items-center justify-between border-t border-gray-100 pt-2">
            {state.entry.source === "AI" && !state.entry.verified ? (
              <span className="text-xs text-amber-600">AI – chưa duyệt</span>
            ) : (
              <span />
            )}
            {!state.entry.source ? (
              // Nothing saved for this word yet, so there is nothing to report.
              <span />
            ) : report === "sent" ? (
              <span className="text-xs text-green-700">Cảm ơn, đã ghi nhận báo cáo</span>
            ) : (
              <button
                type="button"
                onClick={() => sendReport(state.entry.headword)}
                disabled={report === "sending"}
                className="text-xs text-gray-500 hover:text-red-600 disabled:opacity-50"
              >
                {report === "error" ? "Gửi lỗi, thử lại" : "Báo sai nghĩa"}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (isMobile) {
    return createPortal(
      <div className="fixed inset-0 z-[60]">
        <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden />
        <div
          ref={popupRef}
          role="dialog"
          aria-label={`Tra từ ${target.word}`}
          className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-2xl bg-white p-5 pb-8 shadow-xl"
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-300" aria-hidden />
          {body}
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div
      ref={popupRef}
      role="dialog"
      aria-label={`Tra từ ${target.word}`}
      style={{ width: POPUP_WIDTH, top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
      className="fixed z-[60] max-h-[70vh] overflow-y-auto rounded-xl bg-white p-4 shadow-xl ring-1 ring-gray-200"
    >
      {body}
    </div>,
    document.body
  );
}

function SpeakButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-blue-600">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
        <path d="M15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14" strokeLinecap="round" />
      </svg>
    </button>
  );
}
