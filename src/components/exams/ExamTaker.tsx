"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { OPTION_LETTERS } from "@/components/exams/labels";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { TakeData } from "@/lib/exams";

const AUTOSAVE_MS = 15_000;

type SaveState = { status: "idle" | "saving" | "saved" | "error"; at?: Date };

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function ExamTaker({
  examId,
  title,
  data,
  afterSubmitHref,
  inline = false,
}: {
  examId: string;
  title: string;
  data: TakeData;
  /** Inside a full test: go back to the run page instead of the exam result. */
  afterSubmitHref?: string;
  /** Shown inside another page (e.g. under a lesson video): refresh it after submitting. */
  inline?: boolean;
}) {
  const router = useRouter();
  const questions = data.questions;
  const [answers, setAnswers] = useState<Record<string, number>>(data.answers);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [save, setSave] = useState<SaveState>({ status: "idle" });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const answersRef = useRef(answers);
  const dirty = useRef(false);
  const submitted = useRef(false);

  const payload = () =>
    JSON.stringify({
      answers: Object.entries(answersRef.current).map(([questionId, chosenIndex]) => ({ questionId, chosenIndex })),
    });

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (!dirty.current) return true;
    dirty.current = false;
    setSave({ status: "saving" });
    try {
      const res = await fetch(`/api/exams/${examId}/answers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload(),
      });
      if (!res.ok) throw new Error();
      setSave({ status: "saved", at: new Date() });
      return true;
    } catch {
      dirty.current = true; // retry on the next tick
      setSave({ status: "error" });
      return false;
    }
  }, [examId]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    setSubmitError("");
    await saveNow(); // after the deadline the server keeps the last saved answers
    try {
      const res = await fetch(`/api/exams/${examId}/submit`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error);
      if (inline) router.refresh();
      else router.replace(afterSubmitHref ?? `/exams/${examId}/result/${body.attemptId}`);
    } catch (err) {
      submitted.current = false;
      setSubmitting(false);
      setConfirmOpen(false);
      setSubmitError((err as Error).message || "Nộp bài thất bại. Vui lòng thử lại.");
    }
  }, [afterSubmitHref, examId, inline, router, saveNow]);

  // Countdown from the server deadline (corrected for client clock skew).
  useEffect(() => {
    const offset = new Date(data.serverNow).getTime() - Date.now();
    const deadline = new Date(data.deadline).getTime();
    const tick = () => {
      const left = deadline - (Date.now() + offset);
      setRemaining(left);
      if (left <= 0) void submit();
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [data.deadline, data.serverNow, submit]);

  // Autosave every 15s; also flush when the page is hidden or closed.
  useEffect(() => {
    const timer = setInterval(() => void saveNow(), AUTOSAVE_MS);
    const flush = () => {
      if (!dirty.current || submitted.current) return;
      dirty.current = false;
      void fetch(`/api/exams/${examId}/answers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload(),
        keepalive: true,
      });
    };
    const onVisibility = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [examId, saveNow]);

  function choose(questionId: string, option: number) {
    const next = { ...answersRef.current, [questionId]: option };
    answersRef.current = next;
    dirty.current = true;
    setAnswers(next);
  }

  const q = questions[index];
  const answeredCount = questions.filter((x) => answers[x.id] !== undefined).length;
  const unanswered = questions.length - answeredCount;
  const lowTime = remaining !== null && remaining < 60_000;

  return (
    <div>
      {/* Sticky header: title, timer, save state */}
      <div className="sticky top-14 z-10 -mx-4 mb-5 border-b border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-medium text-gray-900">{title}</p>
          <span
            role="timer"
            aria-live="off"
            className={`rounded-lg px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ${
              lowTime ? "bg-red-600 text-white" : "bg-white text-gray-900 ring-1 ring-gray-300"
            }`}
          >
            {remaining === null ? "--:--" : formatClock(remaining)}
          </span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Đã làm {answeredCount}/{questions.length} ·{" "}
          {save.status === "saving"
            ? "Đang lưu..."
            : save.status === "saved"
              ? `Đã lưu lúc ${save.at?.toLocaleTimeString("vi-VN")}`
              : save.status === "error"
                ? "Lưu nháp thất bại, sẽ thử lại"
                : "Tự lưu mỗi 15 giây"}
        </p>
      </div>

      {submitError && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
          {submitError}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        {/* Current question */}
        <section aria-label={`Câu ${index + 1}`} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
          <p className="text-sm font-medium text-blue-700">
            Câu {index + 1} / {questions.length}
          </p>
          <p className="mt-2 text-lg text-gray-900">{q.content}</p>
          {q.audioUrl && (
            <audio key={q.id} controls preload="none" src={q.audioUrl} className="mt-4 w-full">
              Trình duyệt không hỗ trợ phát audio.
            </audio>
          )}

          <div role="radiogroup" aria-label="Đáp án" className="mt-5 space-y-2">
            {q.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(q.id, i)}
                  className={`flex w-full items-start gap-3 rounded-xl px-4 py-3 text-left ring-1 transition ${
                    selected ? "bg-blue-50 ring-2 ring-blue-500" : "bg-white ring-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      selected ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {OPTION_LETTERS[i]}
                  </span>
                  <span className="pt-0.5 text-gray-900">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex justify-between gap-2">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-40"
            >
              ← Câu trước
            </button>
            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Câu sau →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
              >
                Nộp bài
              </button>
            )}
          </div>
        </section>

        {/* Question navigator */}
        <aside className="h-fit rounded-2xl bg-white p-4 ring-1 ring-gray-200 lg:sticky lg:top-36">
          <p className="mb-3 text-sm font-semibold text-gray-900">Danh sách câu</p>
          <div className="grid grid-cols-8 gap-2 sm:grid-cols-10 lg:grid-cols-5">
            {questions.map((x, i) => {
              const done = answers[x.id] !== undefined;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Câu ${i + 1}${done ? ", đã làm" : ", chưa làm"}`}
                  aria-current={i === index ? "step" : undefined}
                  className={`h-9 rounded-lg text-sm font-medium ${
                    done ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  } ${i === index ? "ring-2 ring-orange-400 ring-offset-1" : ""}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-blue-600" /> Đã làm
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-gray-200" /> Chưa làm
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="mt-4 w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
          >
            {submitting ? "Đang nộp..." : "Nộp bài"}
          </button>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Nộp bài?"
        message={
          unanswered
            ? `Bạn còn ${unanswered} câu chưa làm. Câu bỏ trống sẽ tính sai.`
            : "Bạn đã làm hết các câu. Nộp bài ngay?"
        }
        confirmLabel="Nộp bài"
        busy={submitting}
        onConfirm={() => void submit()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
