"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { CSV_COLUMNS, CSV_MAX_BYTES, csvToQuestions, type CsvImportResult } from "@/lib/exam-questions";
import { readUtf8 } from "@/lib/text-file";

type Report = { imported: number; total: number; errors: CsvImportResult["errors"] };

function ErrorList({ errors }: { errors: CsvImportResult["errors"] }) {
  if (!errors.length) return null;
  return (
    <div className="rounded-lg bg-red-50 ring-1 ring-red-200">
      <p className="border-b border-red-200 px-3 py-1.5 text-sm font-medium text-red-800">{errors.length} dòng lỗi (bị bỏ qua)</p>
      <ul className="max-h-48 divide-y divide-red-100 overflow-y-auto text-sm text-red-800">
        {errors.map((e, i) => (
          <li key={i} className="px-3 py-1.5">
            <span className="font-mono font-medium">Dòng {e.line}:</span> {e.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** hasUnsavedEdits: the question editor below has changes that an import would discard. */
export function CsvImport({ examId, hasUnsavedEdits = false }: { examId: string; hasUnsavedEdits?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CsvImportResult | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Bumped after an import so the file input remounts empty.
  const [inputKey, setInputKey] = useState(0);

  async function pick(f: File | null) {
    setFile(f);
    setPreview(null);
    setReport(null);
    setError("");
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv")) return setError("File phải có đuôi .csv.");
    if (f.size > CSV_MAX_BYTES) return setError("File CSV tối đa 2MB.");
    try {
      setPreview(csvToQuestions(await readUtf8(f)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function upload() {
    if (!file) return;
    setConfirmOpen(false);
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/admin/exams/${examId}/import`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Nhập thất bại.");
      setReport(data);
      setPreview(null);
      setFile(null);
      setInputKey((k) => k + 1);
      toast.show(`Đã nhập ${data.imported} câu hỏi`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div>
        <h2 className="font-semibold text-gray-900">Nhập hàng loạt từ CSV</h2>
        <p className="text-sm text-gray-500">
          Tiêu đề cột: <code className="rounded bg-gray-100 px-1 text-xs">{CSV_COLUMNS.join(",")}</code> · correct là A–D ·
          câu hợp lệ được thêm vào cuối đề.
        </p>
      </div>

      <input
        key={inputKey}
        type="file"
        accept=".csv,text/csv"
        onChange={(e) => void pick(e.target.files?.[0] ?? null)}
        className="block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-200 file:px-3 file:py-1.5"
      />

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {preview && (
        <>
          <p className="text-sm text-gray-700">
            Đọc {preview.total} dòng: <strong className="text-green-700">{preview.questions.length} hợp lệ</strong>
            {preview.errors.length > 0 && <>, <strong className="text-red-700">{preview.errors.length} lỗi</strong></>}.
          </p>
          <ErrorList errors={preview.errors} />
          <button
            type="button"
            onClick={() => (hasUnsavedEdits ? setConfirmOpen(true) : void upload())}
            disabled={busy || !preview.questions.length}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? "Đang nhập..." : `Nhập ${preview.questions.length} câu hợp lệ`}
          </button>
        </>
      )}

      {report && (
        <div className="space-y-2">
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-green-200">
            Đã nhập {report.imported}/{report.total} dòng.
          </p>
          <ErrorList errors={report.errors} />
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Bỏ các thay đổi chưa lưu?"
        message="Bạn đang sửa câu hỏi bên dưới mà chưa lưu. Nhập CSV sẽ tải lại danh sách câu hỏi và các thay đổi đó sẽ mất. Hãy bấm “Lưu câu hỏi” trước nếu muốn giữ."
        confirmLabel="Vẫn nhập"
        danger
        busy={busy}
        onConfirm={() => void upload()}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
