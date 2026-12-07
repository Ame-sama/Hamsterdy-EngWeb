"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { scoringConfigSchema, type ScoringConfig } from "@/lib/validation/scoring";

type TableKey = "ielts.listening" | "ielts.reading" | "toeic.listening" | "toeic.reading";
type Row = { min: string; score: string };
type Tables = Record<TableKey, Row[]>;

const TABLES: { key: TableKey; title: string; rawTotal: number; scoreHint: string; step: number }[] = [
  { key: "ielts.listening", title: "IELTS Listening", rawTotal: 40, scoreHint: "Band 0–9, bước 0.5", step: 0.5 },
  { key: "ielts.reading", title: "IELTS Reading (cũng dùng cho Ngữ pháp)", rawTotal: 40, scoreHint: "Band 0–9, bước 0.5", step: 0.5 },
  { key: "toeic.listening", title: "TOEIC Listening", rawTotal: 100, scoreHint: "Điểm 5–495, bước 5", step: 5 },
  { key: "toeic.reading", title: "TOEIC Reading (cũng dùng cho Ngữ pháp)", rawTotal: 100, scoreHint: "Điểm 5–495, bước 5", step: 5 },
];

function toTables(c: ScoringConfig): Tables {
  const rows = (t: readonly (readonly number[])[]) =>
    [...t].sort((a, b) => b[0] - a[0]).map(([min, score]) => ({ min: String(min), score: String(score) }));
  return {
    "ielts.listening": rows(c.ielts.listening),
    "ielts.reading": rows(c.ielts.reading),
    "toeic.listening": rows(c.toeic.listening),
    "toeic.reading": rows(c.toeic.reading),
  };
}

function toConfig(t: Tables): unknown {
  const nums = (rows: Row[]) => rows.map((r) => [Number(r.min), Number(r.score)]);
  return {
    ielts: { rawTotal: 40, listening: nums(t["ielts.listening"]), reading: nums(t["ielts.reading"]) },
    toeic: { rawTotal: 100, listening: nums(t["toeic.listening"]), reading: nums(t["toeic.reading"]) },
  };
}

export function ScoringEditor({ config, source }: { config: ScoringConfig; source: "setting" | "default" }) {
  const router = useRouter();
  const toast = useToast();
  const [tables, setTables] = useState<Tables>(() => toTables(config));
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const edit = (key: TableKey, fn: (rows: Row[]) => Row[]) => {
    setTables((t) => ({ ...t, [key]: fn(t[key]) }));
    setDirty(true);
  };

  async function save() {
    setError("");
    const parsed = scoringConfigSchema.safeParse(toConfig(tables));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Bảng quy đổi không hợp lệ.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/scoring", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Lưu thất bại.");
      toast.show("Đã lưu bảng quy đổi");
      setDirty(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/scoring", { method: "DELETE" });
      if (!res.ok) throw new Error("Khôi phục thất bại.");
      toast.show("Đã khôi phục bảng mặc định");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      setConfirmReset(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span
          className={`rounded-full px-2.5 py-0.5 font-medium ${
            source === "setting" ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-700"
          }`}
        >
          {source === "setting" ? "Đang dùng bảng đã chỉnh sửa" : "Đang dùng bảng mặc định (scoring.json)"}
        </span>
        {dirty && <span className="text-amber-700">Có thay đổi chưa lưu</span>}
      </div>

      <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
        Đây là bảng quy đổi <strong>ước tính, chỉ để tham khảo</strong>; học viên thấy kết quả với nhãn &ldquo;Điểm ước
        tính&rdquo;. Mỗi dòng: từ <em>số câu đúng</em> (quy về thang của bài thi thật) trở lên thì được <em>điểm</em> tương
        ứng. Thay đổi chỉ áp dụng cho các bài nộp sau khi lưu.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        {TABLES.map((t) => (
          <section key={t.key} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
            <h2 className="font-semibold text-gray-900">{t.title}</h2>
            <p className="mb-3 text-xs text-gray-500">
              Số câu đúng / {t.rawTotal} · {t.scoreHint}
            </p>
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500">
                <tr>
                  <th className="pb-1 text-left font-medium">Từ số câu đúng</th>
                  <th className="pb-1 text-left font-medium">Điểm</th>
                  <th className="sr-only">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {tables[t.key].map((row, i) => (
                  <tr key={i}>
                    <td className="py-0.5 pr-2">
                      <input
                        type="number"
                        min={0}
                        max={t.rawTotal}
                        value={row.min}
                        aria-label={`${t.title} dòng ${i + 1}: số câu đúng`}
                        onChange={(e) => edit(t.key, (rows) => rows.map((r, j) => (j === i ? { ...r, min: e.target.value } : r)))}
                        className="w-full rounded-md border border-gray-300 px-2 py-1 tabular-nums"
                      />
                    </td>
                    <td className="py-0.5 pr-2">
                      <input
                        type="number"
                        step={t.step}
                        value={row.score}
                        aria-label={`${t.title} dòng ${i + 1}: điểm`}
                        onChange={(e) => edit(t.key, (rows) => rows.map((r, j) => (j === i ? { ...r, score: e.target.value } : r)))}
                        className="w-full rounded-md border border-gray-300 px-2 py-1 tabular-nums"
                      />
                    </td>
                    <td className="w-8 py-0.5 text-right">
                      <button
                        type="button"
                        onClick={() => edit(t.key, (rows) => rows.filter((_, j) => j !== i))}
                        aria-label={`Xóa dòng ${i + 1}`}
                        className="rounded px-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => edit(t.key, (rows) => [...rows, { min: "", score: "" }])}
              className="mt-2 text-sm font-medium text-blue-600 hover:underline"
            >
              + Thêm dòng
            </button>
          </section>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={save}
          disabled={busy || !dirty}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Đang lưu..." : "Lưu bảng quy đổi"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          disabled={busy || source === "default"}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
        >
          Khôi phục mặc định
        </button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Khôi phục bảng mặc định?"
        message="Bảng đã chỉnh sửa sẽ bị xóa và hệ thống dùng lại src/config/scoring.json."
        confirmLabel="Khôi phục"
        busy={busy}
        onConfirm={reset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
