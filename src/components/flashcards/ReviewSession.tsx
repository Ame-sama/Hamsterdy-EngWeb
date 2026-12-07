"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import type { QueueCard } from "@/lib/review";
import { GRADE_LABEL, GRADES, LEARN_AHEAD_MS, type Grade } from "@/lib/srs";

const GRADE_STYLE: Record<Grade, string> = {
  AGAIN: "bg-red-600 hover:bg-red-700",
  HARD: "bg-orange-500 hover:bg-orange-600",
  GOOD: "bg-green-600 hover:bg-green-700",
  EASY: "bg-blue-600 hover:bg-blue-700",
};
const GRADE_TEXT: Record<Grade, string> = { AGAIN: "text-red-700", HARD: "text-orange-700", GOOD: "text-green-700", EASY: "text-blue-700" };

const LEARNING_STATES = new Set([1, 3]);
const emptyCounts = (): Record<Grade, number> => ({ AGAIN: 0, HARD: 0, GOOD: 0, EASY: 0 });

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready" };

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút ${s % 60} giây`;
}

export function ReviewSession({ deckId }: { deckId: string }) {
  const toast = useToast();
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [queue, setQueue] = useState<QueueCard[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState(emptyCounts);
  const [moreDue, setMoreDue] = useState(0);
  const [newLeft, setNewLeft] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const startedAt = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  // Load a session of cards.
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/review?deckId=${encodeURIComponent(deckId)}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Không tải được thẻ ôn tập.");
        setQueue(data.cards);
        setMoreDue(data.moreDue ?? 0);
        setNewLeft(data.newLeftToday ?? 0);
        setFlipped(false);
        setCounts(emptyCounts());
        setCanUndo(false);
        startedAt.current = null;
        setLoad({ status: "ready" });
      })
      .catch((err: Error) => {
        if (!controller.signal.aborted) setLoad({ status: "error", message: err.message });
      });
    return () => controller.abort();
  }, [deckId, attempt]);

  const restart = () => {
    setLoad({ status: "loading" });
    setAttempt((a) => a + 1);
  };

  const card = queue[0] as QueueCard | undefined;
  const reviewed = GRADES.reduce((s, g) => s + counts[g], 0);

  const grade = useCallback(
    async (g: Grade) => {
      if (!card || !flipped || busy) return;
      startedAt.current ??= Date.now();
      setBusy(true);
      try {
        const res = await fetch("/api/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cardId: card.id, grade: g }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? `Không lưu được kết quả cho "${card.headword}".`);
        const next: QueueCard = data.card;
        // Learning steps due again within the session go to the back of the queue.
        const requeue = LEARNING_STATES.has(next.state) && new Date(next.due).getTime() - Date.now() <= LEARN_AHEAD_MS;
        setQueue((q) => {
          const rest = q.slice(1);
          if (requeue) rest.push(next);
          if (!rest.length) setElapsed(Date.now() - (startedAt.current ?? Date.now()));
          return rest;
        });
        setCounts((c) => ({ ...c, [g]: c[g] + 1 }));
        setFlipped(false);
        setCanUndo(true);
      } catch (err) {
        toast.show((err as Error).message, "error");
      } finally {
        setBusy(false);
      }
    },
    [busy, card, flipped, toast]
  );

  const undo = useCallback(async () => {
    if (!canUndo || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/review/undo", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không hoàn tác được.");
      const restored: QueueCard = data.card;
      setQueue((q) => [restored, ...q.filter((c) => c.id !== restored.id)]);
      setCounts((c) => ({ ...c, [data.grade as Grade]: Math.max(0, c[data.grade as Grade] - 1) }));
      setFlipped(false);
      setCanUndo(false);
      toast.show(`Đã hoàn tác “${restored.headword}”`);
    } catch (err) {
      setCanUndo(false);
      toast.show((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }, [busy, canUndo, toast]);

  // Keyboard: Space/Enter flips, 1–4 grade, U or Ctrl+Z undoes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target;
      if (e.repeat) return;
      if (el instanceof Element && el.closest("input, textarea, select, [contenteditable]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        void undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " || e.code === "Space" || e.key === "Enter") {
        if (el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement) return;
        e.preventDefault();
        if (card) setFlipped((f) => !f);
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        void grade(GRADES[Number(e.key) - 1]);
      } else if (e.key.toLowerCase() === "u") {
        void undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, grade, undo]);

  if (load.status === "loading") {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-2 animate-pulse rounded-full bg-gray-200" />
        <div className="mx-auto h-72 max-w-xl animate-pulse rounded-2xl bg-gray-200" />
      </div>
    );
  }

  if (load.status === "error") {
    return (
      <div role="alert" className="rounded-2xl bg-white p-8 text-center ring-1 ring-gray-200">
        <p className="text-red-600">{load.message}</p>
        <button type="button" onClick={restart} className="mt-3 text-sm font-medium text-blue-600 hover:underline">
          Thử lại
        </button>
      </div>
    );
  }

  const undoButton = canUndo && (
    <button type="button" onClick={() => void undo()} disabled={busy} className="text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50">
      ↶ Hoàn tác <span className="hidden text-xs text-gray-400 sm:inline">(U)</span>
    </button>
  );

  if (!card && reviewed === 0) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-gray-200">
        <p className="text-4xl" aria-hidden>
          🎉
        </p>
        <p className="mt-3 font-medium text-gray-900">Không có thẻ nào cần ôn lúc này</p>
        <p className="mt-1 text-sm text-gray-500">
          {newLeft === 0 ? "Bạn đã học đủ thẻ mới hôm nay. Quay lại vào ngày mai nhé!" : "Quay lại sau nhé!"}
        </p>
        <Link href={`/flashcards/${deckId}`} className="mt-5 inline-block text-sm font-medium text-blue-600 hover:underline">
          ← Về deck
        </Link>
      </div>
    );
  }

  if (!card) {
    const recalled = counts.GOOD + counts.EASY;
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center ring-1 ring-gray-200 sm:p-8">
        <h2 className="text-xl font-semibold text-gray-900">Hoàn thành phiên ôn tập!</h2>
        <dl className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-gray-50 p-3">
            <dt className="text-xs text-gray-500">Lượt ôn</dt>
            <dd className="text-2xl font-bold text-gray-900">{reviewed}</dd>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <dt className="text-xs text-gray-500">Tỉ lệ nhớ</dt>
            <dd className="text-2xl font-bold text-gray-900">{Math.round((recalled / reviewed) * 100)}%</dd>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <dt className="text-xs text-gray-500">Thời gian</dt>
            <dd className="text-sm font-bold text-gray-900">{formatDuration(elapsed)}</dd>
          </div>
        </dl>
        <ul className="mt-5 space-y-2 text-left" aria-label="Phân bố đánh giá">
          {GRADES.map((g) => (
            <li key={g} className="flex items-center gap-3 text-sm">
              <span className={`w-16 font-medium ${GRADE_TEXT[g]}`}>{GRADE_LABEL[g]}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100" aria-hidden>
                <span className={`block h-full ${GRADE_STYLE[g].split(" ")[0]}`} style={{ width: `${(counts[g] / reviewed) * 100}%` }} />
              </span>
              <span className="w-6 text-right tabular-nums text-gray-600">{counts[g]}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {(moreDue > 0 || newLeft > 0) && (
            <button type="button" onClick={restart} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              Ôn tiếp
            </button>
          )}
          <Link href={`/flashcards/${deckId}`} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50">
            Về deck
          </Link>
          {undoButton}
        </div>
      </div>
    );
  }

  const total = reviewed + queue.length;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm text-gray-600">
        <span>
          Còn {queue.length} thẻ · đã ôn {reviewed}
        </span>
        {undoButton}
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={reviewed}>
        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${total ? (reviewed / total) * 100 : 0}%` }} />
      </div>

      {/* 3D flip card */}
      <div className="mx-auto max-w-xl" style={{ perspective: "1200px" }}>
        <div
          role="button"
          tabIndex={0}
          aria-label={flipped ? "Mặt sau thẻ, bấm để lật lại" : "Mặt trước thẻ, bấm để lật"}
          onClick={() => setFlipped((f) => !f)}
          className="relative h-72 cursor-pointer outline-none transition-transform duration-500 focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-80"
          style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "none" }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200"
            style={{ backfaceVisibility: "hidden" }}
            aria-hidden={flipped}
          >
            {card.state === 0 && <span className="absolute top-4 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">Thẻ mới</span>}
            <p className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">{card.headword}</p>
            {card.ipa && <p className="mt-2 font-mono text-sm text-gray-500">US {card.ipa}</p>}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speak(card.headword);
              }}
              aria-label="Nghe phát âm"
              className="mt-4 rounded-full bg-blue-50 p-3 text-blue-600 hover:bg-blue-100"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" />
                <path d="M15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14" strokeLinecap="round" />
              </svg>
            </button>
            <p className="absolute bottom-4 text-xs text-gray-400">
              Bấm thẻ<span className="hidden sm:inline"> hoặc Space</span> để lật
            </p>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-y-auto rounded-2xl bg-blue-50 p-6 text-center shadow-sm ring-1 ring-blue-200"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            aria-hidden={!flipped}
          >
            <p className="text-2xl font-semibold text-gray-900">
              {card.meaningVi ?? <span className="text-base font-normal text-gray-400">Chưa có nghĩa</span>}
            </p>
            <p className="flex flex-wrap items-center justify-center gap-2 text-sm text-gray-600">
              <span className="font-semibold text-gray-800">{card.headword}</span>
              {card.pos && <span className="rounded bg-white px-1.5 py-0.5 text-xs">{card.pos}</span>}
            </p>
            {card.definitionEn && <p className="max-w-md text-sm text-gray-600">{card.definitionEn}</p>}
            {card.example && <p className="mt-1 max-w-md text-sm italic text-gray-600">“{card.example}”</p>}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-2 sm:grid-cols-4">
        {GRADES.map((g, i) => (
          <button
            key={g}
            type="button"
            onClick={() => void grade(g)}
            disabled={!flipped || busy}
            className={`flex flex-col items-center rounded-xl px-3 py-2.5 font-medium text-white transition disabled:opacity-40 ${GRADE_STYLE[g]}`}
          >
            <span>
              {GRADE_LABEL[g]} <span className="hidden text-xs opacity-80 sm:inline">({i + 1})</span>
            </span>
            <span className="text-xs opacity-90">{card.previews[g].label}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 hidden text-center text-xs text-gray-500 sm:block">
        Phím tắt: Space lật thẻ · 1 Học lại · 2 Khó · 3 Tốt · 4 Dễ · U hoàn tác
      </p>
      {!flipped && <p className="mt-2 text-center text-xs text-gray-500 sm:hidden">Lật thẻ để chấm điểm</p>}
    </div>
  );
}
