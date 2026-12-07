"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import {
  buildCuesFromParagraphs,
  buildCuesFromSrt,
  CUE_LIMIT,
  SRT_MAX_BYTES,
  TEXT_MAX_CHARS,
  validateCues,
  type CueBuild,
} from "@/lib/lesson-cues";
import { readUtf8 } from "@/lib/text-file";

type Cue = { startMs: number; endMs: number; en: string; vi?: string };

const ts = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function CuePreview({ cues, total, title }: { cues: Cue[]; total: number; title: string }) {
  return (
    <div className="rounded-lg border border-gray-200">
      <p className="border-b border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600">
        {title} · {Math.min(5, total)}/{total} cue đầu
      </p>
      <ol className="divide-y divide-gray-100 text-sm">
        {cues.slice(0, 5).map((c, i) => (
          <li key={i} className="flex gap-3 px-3 py-2">
            <span className="w-10 shrink-0 font-mono text-xs text-gray-400">{ts(c.startMs)}</span>
            <span className="min-w-0">
              <span className="block text-gray-900">{c.en}</span>
              {c.vi && <span className="block text-gray-500">{c.vi}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Warnings({ build }: { build: CueBuild | null }) {
  if (!build) return null;
  const problem = validateCues(build.cues);
  return (
    <>
      {problem && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {problem}
        </p>
      )}
      {!problem && build.mismatch && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
          Số dòng lệch: EN có {build.enCount}, VI có {build.viCount}. Phụ đề sẽ được ghép theo thứ tự dòng; các dòng thừa sẽ
          không có bản dịch.
        </p>
      )}
    </>
  );
}

async function readSrtFile(file: File): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".srt")) throw new Error(`"${file.name}" không phải file .srt.`);
  if (file.size > SRT_MAX_BYTES) throw new Error(`"${file.name}" vượt quá 2MB.`);
  return readUtf8(file);
}

export function CuesManager({
  lessonId,
  lessonType,
  cueCount,
  firstCues,
}: {
  lessonId: string;
  lessonType: string;
  cueCount: number;
  firstCues: Cue[];
}) {
  const router = useRouter();
  const toast = useToast();
  const mode = lessonType === "VIDEO" ? "srt" : lessonType === "STORY" || lessonType === "READING" ? "text" : null;

  const [enFile, setEnFile] = useState<File | null>(null);
  const [viFile, setViFile] = useState<File | null>(null);
  const [srtBuild, setSrtBuild] = useState<CueBuild | null>(null);
  const [enText, setEnText] = useState("");
  const [viText, setViText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumped after a save so the file inputs remount empty.
  const [inputsKey, setInputsKey] = useState(0);

  const textBuild = useMemo(
    () => (mode === "text" && enText.trim() ? buildCuesFromParagraphs(enText, viText) : null),
    [mode, enText, viText]
  );
  const build = mode === "srt" ? srtBuild : textBuild;
  const blocked = !build || !!validateCues(build.cues);

  if (!mode) return null;

  async function pickSrt(which: "en" | "vi", file: File | null) {
    setError("");
    const nextEn = which === "en" ? file : enFile;
    const nextVi = which === "vi" ? file : viFile;
    if (which === "en") setEnFile(file);
    else setViFile(file);
    if (!nextEn) {
      setSrtBuild(null);
      return;
    }
    try {
      const [en, vi] = await Promise.all([readSrtFile(nextEn), nextVi ? readSrtFile(nextVi) : undefined]);
      setSrtBuild(buildCuesFromSrt(en, vi));
    } catch (err) {
      setSrtBuild(null);
      setError((err as Error).message);
    }
  }

  async function save() {
    if (blocked) return;
    setBusy(true);
    setError("");
    try {
      let res: Response;
      if (mode === "srt") {
        const form = new FormData();
        form.append("en", enFile!);
        if (viFile) form.append("vi", viFile);
        res = await fetch(`/api/admin/lessons/${lessonId}/cues`, { method: "PUT", body: form });
      } else {
        res = await fetch(`/api/admin/lessons/${lessonId}/cues`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ en: enText, vi: viText || undefined }),
        });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Lưu thất bại.");
      toast.show(`Đã lưu ${data.cueCount} cue`);
      setEnFile(null);
      setViFile(null);
      setSrtBuild(null);
      setInputsKey((k) => k + 1);
      setEnText("");
      setViText("");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const fileInput = (which: "en" | "vi", label: string, file: File | null) => (
    <label className="block rounded-lg border border-dashed border-gray-300 p-3 text-sm hover:bg-gray-50">
      <span className="font-medium text-gray-700">{label}</span>
      <input
        key={inputsKey}
        type="file"
        accept=".srt"
        onChange={(e) => void pickSrt(which, e.target.files?.[0] ?? null)}
        className="mt-1 block w-full text-xs text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-gray-200 file:px-2 file:py-1"
      />
      {file && <span className="mt-1 block text-xs text-gray-500">{(file.size / 1024).toFixed(1)}KB</span>}
    </label>
  );

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div>
        <h2 className="font-semibold text-gray-900">{mode === "srt" ? "Phụ đề (SRT)" : "Nội dung song ngữ"}</h2>
        <p className="text-sm text-gray-500">
          Hiện có {cueCount} cue. Lưu mới sẽ <strong>ghi đè toàn bộ</strong> (tối đa {CUE_LIMIT} cue).
        </p>
      </div>

      {cueCount > 0 && !build && <CuePreview cues={firstCues} total={cueCount} title="Đang dùng" />}

      {mode === "srt" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {fileInput("en", "Tiếng Anh (bắt buộc)", enFile)}
          {fileInput("vi", "Tiếng Việt (tùy chọn)", viFile)}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              ["Tiếng Anh (bắt buộc)", enText, setEnText],
              ["Tiếng Việt (tùy chọn)", viText, setViText],
            ] as const
          ).map(([label, value, setter]) => (
            <label key={label} className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">{label}</span>
              <textarea
                rows={10}
                value={value}
                maxLength={TEXT_MAX_CHARS}
                onChange={(e) => setter(e.target.value)}
                placeholder="Mỗi đoạn cách nhau bằng một dòng trống."
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm"
              />
            </label>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <Warnings build={build} />
      {build && build.cues.length > 0 && <CuePreview cues={build.cues} total={build.cues.length} title="Xem trước" />}

      <button
        type="button"
        onClick={save}
        disabled={busy || blocked}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {busy ? "Đang lưu..." : build ? `Lưu ${build.cues.length} cue (ghi đè)` : "Lưu"}
      </button>
    </section>
  );
}
