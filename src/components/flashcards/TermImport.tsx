"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  COLUMN_ROLES,
  defaultColumns,
  detectOptions,
  IMPORT_BATCH_SIZE,
  importableRows,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  parseImport,
  ROLE_LABEL,
  summarize,
  type ColumnRole,
  type ParsedRow,
} from "@/lib/term-import";

const control =
  "rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

const FIELD_SEPS = [
  { id: "tab", label: "Tab", value: "\t" },
  { id: "comma", label: "Dấu phẩy ( , )", value: "," },
  { id: "semicolon", label: "Chấm phẩy ( ; )", value: ";" },
  { id: "pipe", label: "Gạch đứng ( | )", value: "|" },
  { id: "custom", label: "Tự nhập", value: "" },
];

type RowResult = { line: number; term: string; status: "added" | "duplicate" | "invalid"; missingMeaning?: boolean; message?: string };

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Anki-style import: file or pasted text, chosen separators and column roles, live preview. */
export function TermImport({ deckId, existingTerms }: { deckId: string; existingTerms: string[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState("");
  const [sepId, setSepId] = useState("tab");
  const [customSep, setCustomSep] = useState("");
  const [rowMode, setRowMode] = useState<"newline" | "custom">("newline");
  const [customRowSep, setCustomRowSep] = useState("");
  const [hasHeader, setHasHeader] = useState(false);
  const [columns, setColumns] = useState<ColumnRole[]>(["term", "meaningVi", "example"]);
  const [aiFill, setAiFill] = useState(true);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<RowResult[] | null>(null);
  const [importError, setImportError] = useState("");

  const fieldSep = sepId === "custom" ? customSep : FIELD_SEPS.find((s) => s.id === sepId)!.value;
  const rowSep = rowMode === "newline" ? "\n" : customRowSep;
  const existing = useMemo(() => new Set(existingTerms), [existingTerms]);

  const rows = useMemo<ParsedRow[]>(
    () => (text && fieldSep && rowSep ? parseImport(text, { fieldSep, rowSep, hasHeader, columns }) : []),
    [text, fieldSep, rowSep, hasHeader, columns]
  );
  const columnCount = useMemo(() => Math.max(1, ...rows.slice(0, 50).map((r) => r.fields.length)), [rows]);
  const toImport = importableRows(rows).filter((r) => !existing.has(r.term!));
  const summary = summarize(rows);
  const inDeck = importableRows(rows).length - toImport.length;
  const hasTermColumn = columns.includes("term");

  function loadText(value: string) {
    setText(value);
    setResults(null);
    setImportError("");
    const detected = detectOptions(value);
    const match = FIELD_SEPS.find((s) => s.value === detected.fieldSep);
    setSepId(match ? match.id : "custom");
    if (!match) setCustomSep(detected.fieldSep);
    const first = parseImport(value, { fieldSep: detected.fieldSep, rowSep: "\n", hasHeader: false, columns: [] });
    setColumns(defaultColumns(Math.max(1, ...first.slice(0, 50).map((r) => r.fields.length))));
  }

  function onFile(file: File | undefined) {
    setFileError("");
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setFileError("File tối đa 1MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => loadText(String(reader.result ?? ""));
    reader.onerror = () => setFileError("Không đọc được file.");
    reader.readAsText(file, "utf-8");
  }

  function setRole(col: number, role: ColumnRole) {
    setColumns((cols) => {
      const next = Array.from({ length: Math.max(cols.length, col + 1) }, (_, i) => cols[i] ?? "skip");
      // Only one column can be the term.
      if (role === "term") next.forEach((r, i) => r === "term" && (next[i] = "skip"));
      next[col] = role;
      return next;
    });
  }

  function downloadErrors() {
    const bad = rows.filter((r) => r.errors.length || r.duplicateInFile);
    const lines = bad.map((r) => `Dòng ${r.line}\t${r.fields.join(" | ")}\t${r.errors.join("; ") || "Trùng trong file"}`);
    download("dong-loi.txt", ["Dòng\tNội dung\tLỗi", ...lines].join("\n"));
  }

  async function runImport() {
    if (!toImport.length || toImport.length > MAX_IMPORT_ROWS) return;
    setImportError("");
    setResults(null);
    const importId = crypto.randomUUID();
    const all: RowResult[] = [];
    setProgress({ done: 0, total: toImport.length });
    try {
      for (let i = 0; i < toImport.length; i += IMPORT_BATCH_SIZE) {
        const batch = toImport.slice(i, i + IMPORT_BATCH_SIZE).map((r) => ({
          line: r.line,
          term: r.term!,
          meaningVi: r.meaningVi,
          pos: r.pos,
          ipa: r.ipa,
          definitionEn: r.definitionEn,
          example: r.example,
        }));
        const res = await fetch(`/api/decks/${deckId}/terms/import`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ importId, aiFill, rows: batch }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Nhập thất bại.");
        all.push(...data.results);
        setProgress({ done: Math.min(toImport.length, i + batch.length), total: toImport.length });
      }
    } catch (err) {
      setImportError(`${(err as Error).message} Các dòng đã nhập trước đó vẫn được giữ.`);
    } finally {
      setProgress(null);
      setResults(all);
      router.refresh();
    }
  }

  const added = results?.filter((r) => r.status === "added") ?? [];
  const notAdded = results?.filter((r) => r.status !== "added") ?? [];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700" htmlFor="import-file">
          Chọn file (.txt, .csv, .tsv, tối đa 1MB) hoặc dán nội dung
        </label>
        <input id="import-file" type="file" accept=".txt,.csv,.tsv,text/plain,text/csv,text/tab-separated-values" onChange={(e) => onFile(e.target.files?.[0])} className="block w-full text-sm" />
        {fileError && <p className="text-sm text-red-600">{fileError}</p>}
        <textarea
          aria-label="Dán nội dung"
          rows={5}
          value={text}
          onChange={(e) => loadText(e.target.value)}
          placeholder={"apple\tquả táo\tI eat an apple every day.\ngive up\tbỏ cuộc"}
          className={`${control} block w-full font-mono`}
        />
      </div>

      <div className="grid gap-3 rounded-xl bg-gray-50 p-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-gray-700">
          <span className="block font-medium">Ngăn cách các phần (cột)</span>
          <span className="flex gap-2">
            <select value={sepId} onChange={(e) => setSepId(e.target.value)} className={control}>
              {FIELD_SEPS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            {sepId === "custom" && (
              <input value={customSep} onChange={(e) => setCustomSep(e.target.value.slice(0, 3))} placeholder="vd. ::" aria-label="Ký tự ngăn cách cột" className={`${control} w-20 font-mono`} />
            )}
          </span>
        </label>
        <label className="space-y-1 text-sm text-gray-700">
          <span className="block font-medium">Ngăn cách các dòng</span>
          <span className="flex gap-2">
            <select value={rowMode} onChange={(e) => setRowMode(e.target.value as "newline" | "custom")} className={control}>
              <option value="newline">Xuống dòng</option>
              <option value="custom">Tự nhập</option>
            </select>
            {rowMode === "custom" && (
              <input value={customRowSep} onChange={(e) => setCustomRowSep(e.target.value.slice(0, 3))} placeholder="vd. ||" aria-label="Ký tự ngăn cách dòng" className={`${control} w-20 font-mono`} />
            )}
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} className="h-4 w-4" />
          Dòng đầu là tiêu đề (bỏ qua)
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={aiFill} onChange={(e) => setAiFill(e.target.checked)} className="h-4 w-4" />
          Dùng AI điền nghĩa còn thiếu (tối đa 30 từ mỗi lần)
        </label>
      </div>

      {rows.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl ring-1 ring-gray-200">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 py-2 text-xs font-medium text-gray-500">#</th>
                  {Array.from({ length: columnCount }, (_, col) => (
                    <th key={col} className="px-2 py-2">
                      <select aria-label={`Vai trò cột ${col + 1}`} value={columns[col] ?? "skip"} onChange={(e) => setRole(col, e.target.value as ColumnRole)} className={`${control} w-full`}>
                        {COLUMN_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </select>
                    </th>
                  ))}
                  <th className="px-2 py-2 text-xs font-medium text-gray-500">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.slice(0, 20).map((r) => {
                  const status = r.errors.length ? r.errors.join("; ") : r.duplicateInFile ? "Trùng trong file" : existing.has(r.term!) ? "Đã có trong deck" : "OK";
                  const ok = status === "OK";
                  return (
                    <tr key={r.line} className={ok ? "" : "bg-red-50/50"}>
                      <td className="px-2 py-1.5 text-xs text-gray-400">{r.line}</td>
                      {Array.from({ length: columnCount }, (_, col) => (
                        <td key={col} className="max-w-[14rem] truncate px-2 py-1.5 text-gray-800" title={r.fields[col]}>
                          {r.fields[col]}
                        </td>
                      ))}
                      <td className={`px-2 py-1.5 text-xs ${ok ? "text-green-700" : "text-red-700"}`}>{status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
            <span>{summary.total} dòng</span>
            <span className="text-green-700">{toImport.length} sẽ được nhập</span>
            {summary.invalid > 0 && <span className="text-red-700">{summary.invalid} lỗi</span>}
            {summary.duplicates > 0 && <span className="text-amber-700">{summary.duplicates} trùng trong file</span>}
            {inDeck > 0 && <span className="text-amber-700">{inDeck} đã có trong deck</span>}
            {(summary.invalid > 0 || summary.duplicates > 0) && (
              <button type="button" onClick={downloadErrors} className="font-medium text-blue-600 hover:underline">
                Tải danh sách dòng lỗi
              </button>
            )}
          </div>
          {!hasTermColumn && <p className="text-sm text-red-600">Hãy chọn một cột là “Từ / Cụm từ”.</p>}
          {toImport.length > MAX_IMPORT_ROWS && <p className="text-sm text-red-600">Mỗi lần chỉ nhập tối đa {MAX_IMPORT_ROWS} dòng. Hãy chia file nhỏ hơn.</p>}
        </>
      )}

      {progress && (
        <div aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Đang nhập {progress.done}/{progress.total}...
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => void runImport()}
        disabled={!!progress || !hasTermColumn || !toImport.length || toImport.length > MAX_IMPORT_ROWS}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
      >
        {progress ? "Đang nhập..." : `Nhập ${toImport.length} từ`}
      </button>

      {importError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {importError}
        </p>
      )}

      {results && (
        <div className="space-y-2 rounded-xl bg-gray-50 p-3 text-sm" aria-live="polite">
          <p className="font-medium text-gray-900">
            Đã thêm {added.length} thẻ
            {added.some((r) => r.missingMeaning) && <span className="text-amber-700"> ({added.filter((r) => r.missingMeaning).length} thẻ chưa có nghĩa)</span>}
            {notAdded.length > 0 && <span className="text-gray-600"> · {notAdded.length} dòng không thêm</span>}
          </p>
          {notAdded.length > 0 && (
            <ul className="max-h-40 space-y-0.5 overflow-y-auto text-gray-600">
              {notAdded.map((r) => (
                <li key={`${r.line}-${r.term}`}>
                  Dòng {r.line} · <strong>{r.term}</strong>: {r.message ?? (r.status === "duplicate" ? "Trùng" : "Lỗi")}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
