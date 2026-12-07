"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { MAX_QUESTIONS, questionsSchema } from "@/lib/exam-questions";

const LETTERS = ["A", "B", "C", "D"];
const input =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

export type EditableQuestion = {
  id?: string;
  content: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  audioUrl: string;
};

type Row = EditableQuestion & { uid: string };

let uidCounter = 0;
const withUid = (q: EditableQuestion): Row => ({ ...q, uid: q.id ?? `new-${++uidCounter}` });
const blank = (): Row => withUid({ content: "", options: ["", "", "", ""], correctIndex: 0, explanation: "", audioUrl: "" });

export function QuestionEditor({
  examId,
  initial,
  submissionCount,
  onDirtyChange,
}: {
  examId: string;
  initial: EditableQuestion[];
  submissionCount: number;
  /** Told whenever the editor gains or loses unsaved changes. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>(() => initial.map(withUid));
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const update = (uid: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
    setDirty(true);
  };
  const move = (index: number, dir: -1 | 1) => {
    setRows((rs) => {
      const next = [...rs];
      const j = index + dir;
      if (j < 0 || j >= next.length) return rs;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
    setDirty(true);
  };
  const remove = (uid: string) => {
    setRows((rs) => rs.filter((r) => r.uid !== uid));
    setDirty(true);
  };

  function validate() {
    const payload = rows.map((r) => ({
      ...(r.id ? { id: r.id } : {}),
      content: r.content,
      options: r.options,
      correctIndex: r.correctIndex,
      ...(r.explanation.trim() ? { explanation: r.explanation } : {}),
      ...(r.audioUrl.trim() ? { audioUrl: r.audioUrl } : {}),
    }));
    const parsed = questionsSchema.safeParse(payload);
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }
    const errs: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const i = issue.path[0];
      if (typeof i === "number") errs[rows[i].uid] ??= issue.message;
      else setFormError(issue.message);
    }
    setErrors(errs);
    return null;
  }

  function requestSave() {
    setFormError("");
    if (!validate()) return;
    // Editing questions of an exam with submissions affects learners' history.
    if (submissionCount > 0) setConfirmOpen(true);
    else void save();
  }

  async function save() {
    const questions = validate();
    if (!questions) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}/questions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Lưu thất bại.");
      toast.show(`Đã lưu ${data.count} câu hỏi`);
      setDirty(false);
      router.refresh();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900">Câu hỏi ({rows.length})</h2>
        {dirty && <span className="text-sm text-amber-700">Có thay đổi chưa lưu</span>}
      </div>

      {submissionCount > 0 && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
          Đề thi này đã có {submissionCount} bài nộp. Sửa câu hỏi sẽ khiến đáp án chi tiết của các bài đã nộp không còn
          khớp với đề.
        </p>
      )}

      <ol className="space-y-4">
        {rows.map((q, i) => (
          <li key={q.uid} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">Câu {i + 1}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Đưa câu ${i + 1} lên`}
                  className="rounded-lg px-2 py-1 text-sm text-gray-600 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === rows.length - 1}
                  aria-label={`Đưa câu ${i + 1} xuống`}
                  className="rounded-lg px-2 py-1 text-sm text-gray-600 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => remove(q.uid)}
                  className="rounded-lg px-2 py-1 text-sm text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                >
                  Xóa
                </button>
              </div>
            </div>

            <textarea
              aria-label={`Nội dung câu ${i + 1}`}
              rows={2}
              value={q.content}
              onChange={(e) => update(q.uid, { content: e.target.value })}
              placeholder="Nội dung câu hỏi"
              className={input}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Đáp án câu ${i + 1}`}>
              {q.options.map((opt, oi) => (
                <label
                  key={oi}
                  className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ring-1 ${
                    q.correctIndex === oi ? "bg-green-50 ring-green-300" : "ring-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name={`correct-${q.uid}`}
                    checked={q.correctIndex === oi}
                    onChange={() => update(q.uid, { correctIndex: oi })}
                    aria-label={`Đáp án đúng là ${LETTERS[oi]}`}
                  />
                  <span className="w-4 text-sm font-semibold text-gray-700">{LETTERS[oi]}</span>
                  <input
                    value={opt}
                    onChange={(e) => {
                      const options = [...q.options];
                      options[oi] = e.target.value;
                      update(q.uid, { options });
                    }}
                    aria-label={`Đáp án ${LETTERS[oi]} câu ${i + 1}`}
                    className="min-w-0 flex-1 border-0 bg-transparent px-1 py-0.5 text-sm outline-none"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <textarea
                aria-label={`Giải thích câu ${i + 1}`}
                rows={2}
                value={q.explanation}
                onChange={(e) => update(q.uid, { explanation: e.target.value })}
                placeholder="Giải thích (tùy chọn)"
                className={input}
              />
              <input
                aria-label={`Link audio câu ${i + 1}`}
                value={q.audioUrl}
                onChange={(e) => update(q.uid, { audioUrl: e.target.value })}
                placeholder="Link audio https://... (tùy chọn)"
                className={`${input} h-fit`}
              />
            </div>
            {errors[q.uid] && <p className="mt-2 text-sm text-red-600">{errors[q.uid]}</p>}
          </li>
        ))}
      </ol>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => {
            setRows((rs) => [...rs, blank()]);
            setDirty(true);
          }}
          disabled={rows.length >= MAX_QUESTIONS}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-white disabled:opacity-50"
        >
          + Thêm câu hỏi
        </button>
        <button
          type="button"
          onClick={requestSave}
          disabled={busy || !dirty}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Đang lưu..." : "Lưu câu hỏi"}
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Sửa câu hỏi của đề đã có bài nộp?"
        message={`Đề thi này đã có ${submissionCount} bài nộp. Thay đổi câu hỏi có thể làm đáp án chi tiết của học viên không còn khớp. Bạn có chắc không?`}
        confirmLabel="Vẫn lưu"
        danger
        busy={busy}
        onConfirm={() => void save()}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
