"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { WritingFeedbackView } from "@/components/writing/WritingFeedbackView";
import { countWords, minAcceptedWords, WRITING_TEXT_MAX, type WritingFeedback } from "@/lib/writing-shared";

const AUTOSAVE_MS = 15_000;

type BundleMode = {
  attemptId: string;
  deadline: string;
  serverNow: string;
  initialDraft: string;
  /** Where to continue once the part is submitted. */
  doneHref: string;
};

function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Writing box with live word count; in a full test it is timed and autosaves a draft. */
export function WritingEditor({
  promptId,
  minWords,
  maxWords,
  bundle,
}: {
  promptId: string;
  minWords: number;
  maxWords: number;
  bundle?: BundleMode;
}) {
  const router = useRouter();
  const [text, setText] = useState(bundle?.initialDraft ?? "");
  const [phase, setPhase] = useState<"writing" | "submitting" | "done">("writing");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [saveState, setSaveState] = useState("");

  const textRef = useRef(text);
  const dirty = useRef(false);
  const submitted = useRef(false);

  const words = countWords(text);
  const minOk = minAcceptedWords(minWords);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    const current = textRef.current;
    if (!bundle && countWords(current) < minOk) {
      setError(`Cần ít nhất ${minOk} từ để chấm.`);
      return;
    }
    if (!current.trim()) {
      setError("Bạn chưa viết gì.");
      if (!bundle) return;
    }
    submitted.current = true;
    setPhase("submitting");
    setError("");
    try {
      const res = await fetch("/api/writing/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promptId, text: current.trim() || "(no answer)", ...(bundle ? { bundleAttemptId: bundle.attemptId } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không chấm được bài. Vui lòng thử lại.");
      setFeedback(data.feedback);
      setRemaining(data.remaining ?? null);
      setPhase("done");
    } catch (err) {
      submitted.current = false;
      setPhase("writing");
      setError((err as Error).message);
    }
  }, [bundle, minOk, promptId]);

  // Full test: countdown from the server deadline; submit automatically at 0.
  useEffect(() => {
    if (!bundle) return;
    const offset = new Date(bundle.serverNow).getTime() - Date.now();
    const deadline = new Date(bundle.deadline).getTime();
    const tick = () => {
      const ms = deadline - (Date.now() + offset);
      setLeft(ms);
      if (ms <= 0) void submit();
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [bundle, submit]);

  // Full test: autosave the draft every 15 seconds while it changes.
  useEffect(() => {
    if (!bundle) return;
    const t = setInterval(async () => {
      if (!dirty.current || submitted.current) return;
      dirty.current = false;
      setSaveState("Đang lưu nháp...");
      const res = await fetch(`/api/bundles/attempts/${bundle.attemptId}/draft`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textRef.current }),
      }).catch(() => null);
      if (res?.ok) setSaveState(`Đã lưu nháp lúc ${new Date().toLocaleTimeString("vi-VN")}`);
      else {
        dirty.current = true;
        setSaveState("Lưu nháp thất bại, sẽ thử lại");
      }
    }, AUTOSAVE_MS);
    return () => clearInterval(t);
  }, [bundle]);

  if (phase === "done" && feedback) {
    return (
      <div className="space-y-4">
        <WritingFeedbackView feedback={feedback} remaining={remaining} />
        {bundle ? (
          <button
            type="button"
            onClick={() => router.push(bundle.doneHref)}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 sm:w-auto"
          >
            Tiếp tục bài thi →
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              submitted.current = false;
              setFeedback(null);
              setPhase("writing");
            }}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
          >
            Sửa và nộp lại
          </button>
        )}
      </div>
    );
  }

  const countColor = words < minWords ? "text-amber-700" : words > maxWords ? "text-red-600" : "text-green-700";

  return (
    <div className="space-y-3">
      {bundle && (
        <div className="flex items-center justify-between rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200">
          <span className="text-sm text-gray-600">{saveState || "Tự lưu nháp mỗi 15 giây"}</span>
          <span
            role="timer"
            className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold tabular-nums ${
              left !== null && left < 60_000 ? "bg-red-600 text-white" : "bg-gray-100 text-gray-900"
            }`}
          >
            {left === null ? "--:--" : clock(left)}
          </span>
        </div>
      )}
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          textRef.current = e.target.value;
          dirty.current = true;
        }}
        disabled={phase === "submitting"}
        maxLength={WRITING_TEXT_MAX}
        rows={14}
        spellCheck={false}
        aria-label="Bài viết của bạn"
        placeholder="Viết bài của bạn bằng tiếng Anh tại đây..."
        className="block w-full rounded-xl border border-gray-300 bg-white p-4 text-base leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`text-sm font-medium ${countColor}`}>
          {words} từ <span className="font-normal text-gray-500">· yêu cầu {minWords}–{maxWords} từ</span>
        </p>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={phase === "submitting" || (!bundle && words < minOk)}
          className="rounded-xl bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {phase === "submitting" ? "AI đang chấm (tối đa ~30 giây)..." : bundle ? "Nộp phần Viết" : "Nộp bài để chấm"}
        </button>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
