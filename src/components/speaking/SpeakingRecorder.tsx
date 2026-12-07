"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_SEC = 60;
const MAX_BYTES = 2 * 1024 * 1024;
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];

type Feedback = {
  pronunciation: number;
  fluency: number;
  grammar: number;
  overall: number;
  comments: string[];
  correctedSentences: string[];
};

type Phase = "idle" | "starting" | "recording" | "submitting" | "failed" | "done";
type MicIssue = "denied" | "unsupported" | "nodevice" | null;

const SCORE_LABELS: [keyof Feedback, string][] = [
  ["pronunciation", "Phát âm"],
  ["fluency", "Độ trôi chảy"],
  ["grammar", "Ngữ pháp"],
];

function pickMimeType(): string | undefined {
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t));
}

function extFor(type: string) {
  if (type.includes("ogg")) return "ogg";
  if (type.includes("mp4")) return "m4a";
  return "webm";
}

function scoreColor(n: number) {
  if (n >= 80) return "text-green-600";
  if (n >= 50) return "text-amber-600";
  return "text-red-600";
}

export function SpeakingRecorder({
  topicId,
  bundleAttemptId,
  onGraded,
}: {
  topicId: string;
  /** Set when recording the Speaking part of a full test. */
  bundleAttemptId?: string;
  /** Called after a successful grading (e.g. to return to the full test). */
  onGraded?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [micIssue, setMicIssue] = useState<MicIssue>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // The last recording stays in memory so a failed submission can be retried.
  const blobRef = useRef<Blob | null>(null);

  const releaseMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  }, []);

  useEffect(
    () => () => {
      const rec = recorderRef.current;
      if (rec && rec.state !== "inactive") {
        rec.onstop = null;
        rec.stop();
      }
      releaseMic();
    },
    [releaseMic]
  );

  const submit = useCallback(async () => {
    const blob = blobRef.current;
    if (!blob) return;
    setPhase("submitting");
    setError(null);
    setCanRetry(false);
    if (blob.size > MAX_BYTES) {
      setPhase("failed");
      setError("Bản ghi âm vượt quá 2MB. Vui lòng ghi âm ngắn hơn.");
      return;
    }
    const form = new FormData();
    form.append("topicId", topicId);
    if (bundleAttemptId) form.append("bundleAttemptId", bundleAttemptId);
    form.append("audio", new File([blob], `recording.${extFor(blob.type)}`, { type: blob.type }));
    try {
      const res = await fetch("/api/speaking/submit", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as {
        feedback?: Feedback;
        remaining?: number;
        error?: string;
      };
      if (res.ok && data.feedback) {
        setFeedback(data.feedback);
        setRemaining(data.remaining ?? null);
        setPhase("done");
        onGraded?.();
        return;
      }
      setError(data.error ?? "Không thể chấm bài. Vui lòng thử lại.");
      // Server-side and AI failures can be retried with the same recording.
      setCanRetry(res.status >= 500);
    } catch {
      setError("Mất kết nối mạng. Vui lòng kiểm tra và thử lại.");
      setCanRetry(true);
    }
    setPhase("failed");
  }, [topicId, bundleAttemptId, onGraded]);

  const drawWaveform = useCallback((analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const data = new Uint8Array(analyser.fftSize);
    const draw = () => {
      const { width, height } = canvas;
      analyser.getByteTimeDomainData(data);
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
      ctx.strokeStyle = "#2563eb";
      ctx.beginPath();
      const step = width / data.length;
      for (let i = 0; i < data.length; i++) {
        const y = (data[i] / 255) * height;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * step, y);
      }
      ctx.stroke();
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
  }, []);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setCanRetry(false);
    setFeedback(null);
    setMicIssue(null);
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicIssue("unsupported");
      return;
    }
    setPhase("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setMicIssue(name === "NotFoundError" || name === "OverconstrainedError" ? "nodevice" : "denied");
      setPhase("idle");
      return;
    }
    streamRef.current = stream;

    // Live waveform.
    const audioCtx = new AudioContext();
    audioCtxRef.current = audioCtx;
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    }
    drawWaveform(analyser);

    const mimeType = pickMimeType();
    const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 32_000 });
    recorderRef.current = rec;
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      releaseMic();
      blobRef.current = new Blob(chunksRef.current, { type: rec.mimeType || mimeType || "audio/webm" });
      chunksRef.current = [];
      void submit();
    };
    rec.start(250);

    const startedAt = Date.now();
    setElapsed(0);
    setPhase("recording");
    timerRef.current = setInterval(() => {
      const sec = Math.min(MAX_SEC, Math.floor((Date.now() - startedAt) / 1000));
      setElapsed(sec);
      // 60-second cap: stop and submit automatically.
      if (sec >= MAX_SEC) stop();
    }, 200);
  }, [drawWaveform, releaseMic, stop, submit]);

  const recording = phase === "recording";
  const busy = phase === "starting" || phase === "submitting";
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-gray-200 sm:p-6">
        <div className="relative h-24 overflow-hidden rounded-xl bg-gray-50 sm:h-28">
          <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />
          {!recording && (
            <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-gray-400">
              {phase === "submitting" ? "Đang chấm bài, vui lòng đợi (tối đa ~25 giây)..." : "Sóng âm sẽ hiện ở đây khi ghi âm"}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-sm">
          <span className={`flex items-center gap-2 font-medium ${recording ? "text-red-600" : "text-gray-500"}`}>
            {recording && <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />}
            {recording ? "Đang ghi âm" : "Sẵn sàng"}
          </span>
          <span className="tabular-nums text-gray-600" aria-live="polite">
            {mmss(elapsed)} / {mmss(MAX_SEC)}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full bg-blue-600 transition-[width]" style={{ width: `${(elapsed / MAX_SEC) * 100}%` }} />
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {recording ? (
            <button
              type="button"
              onClick={stop}
              className="w-full rounded-xl bg-red-600 px-4 py-3 font-medium text-white hover:bg-red-700 sm:w-auto"
            >
              Dừng &amp; Nộp bài
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {phase === "starting" ? "Đang mở micro..." : phase === "submitting" ? "Đang chấm bài..." : phase === "idle" ? "Bắt đầu ghi âm" : "Ghi âm lại"}
            </button>
          )}
          {phase === "failed" && canRetry && (
            <button
              type="button"
              onClick={submit}
              className="w-full rounded-xl bg-white px-4 py-3 font-medium text-blue-700 ring-1 ring-blue-300 hover:bg-blue-50 sm:w-auto"
            >
              Thử lại
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-gray-500">Tối đa {MAX_SEC} giây; hết giờ bài sẽ được tự động nộp. Bản ghi âm không được lưu trữ.</p>
      </div>

      {micIssue && <MicHelp issue={micIssue} />}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
          {error}
          {canRetry && <span className="block mt-1 text-red-600">Bản ghi âm vẫn được giữ, bấm “Thử lại” để gửi lại mà không cần nói lại.</span>}
        </div>
      )}

      {feedback && <FeedbackView feedback={feedback} remaining={remaining} />}
    </div>
  );
}

function MicHelp({ issue }: { issue: Exclude<MicIssue, null> }) {
  if (issue === "unsupported") {
    return (
      <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
        Trình duyệt này không hỗ trợ ghi âm. Vui lòng dùng phiên bản mới của Chrome, Edge, Firefox hoặc Safari (trang phải mở bằng HTTPS).
      </div>
    );
  }
  if (issue === "nodevice") {
    return (
      <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
        Không tìm thấy micro. Hãy cắm micro hoặc tai nghe có micro rồi bấm “Bắt đầu ghi âm” lại.
      </div>
    );
  }
  return (
    <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      <p className="font-medium">Bạn chưa cho phép trang sử dụng micro.</p>
      <p className="mt-1">Cách bật lại quyền micro:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>
          <b>Chrome / Edge (máy tính):</b> bấm biểu tượng ổ khóa hoặc cài đặt bên trái thanh địa chỉ → Micro → Cho phép, rồi tải lại trang.
        </li>
        <li>
          <b>Firefox:</b> bấm biểu tượng micro gạch chéo trên thanh địa chỉ → bỏ chặn, rồi tải lại trang.
        </li>
        <li>
          <b>Safari (iPhone/iPad):</b> Cài đặt → Safari → Micrô → Cho phép (hoặc bấm “aA” trên thanh địa chỉ → Cài đặt trang web).
        </li>
        <li>
          <b>Chrome (Android):</b> bấm ⋮ → Cài đặt → Cài đặt trang web → Micrô → cho phép trang này.
        </li>
        <li>Kiểm tra cả quyền micro của hệ điều hành cho trình duyệt.</li>
      </ul>
    </div>
  );
}

function FeedbackView({ feedback, remaining }: { feedback: Feedback; remaining: number | null }) {
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-gray-200 sm:p-6" aria-labelledby="speaking-result">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="speaking-result" className="text-lg font-semibold text-gray-900">
          Kết quả
        </h2>
        {remaining !== null && <span className="text-xs text-gray-500">Còn {remaining} lượt nộp hôm nay</span>}
      </div>

      <div className="mt-4 flex items-center gap-4 rounded-xl bg-blue-50 p-4">
        <span className={`text-4xl font-bold tabular-nums ${scoreColor(feedback.overall)}`}>{feedback.overall}</span>
        <span className="text-sm text-gray-700">Điểm tổng / 100</span>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        {SCORE_LABELS.map(([key, label]) => (
          <div key={key} className="rounded-xl bg-gray-50 p-3 text-center">
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className={`mt-1 text-2xl font-semibold tabular-nums ${scoreColor(feedback[key] as number)}`}>
              {feedback[key] as number}
            </dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 font-medium text-gray-900">Nhận xét</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
        {feedback.comments.map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>

      {feedback.correctedSentences.length > 0 && (
        <>
          <h3 className="mt-6 font-medium text-gray-900">Câu đã sửa</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {feedback.correctedSentences.map((s, i) => (
              <li key={i} className="rounded-lg bg-green-50 px-3 py-2 text-green-900">
                {s}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-6 text-xs italic text-gray-500">Kết quả AI chỉ mang tính tham khảo.</p>
    </section>
  );
}
