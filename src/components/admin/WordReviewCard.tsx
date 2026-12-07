"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import type { ReviewWord } from "@/lib/admin-words";
import { wordReviewSchema } from "@/lib/validation/admin";
import type { WordSense } from "@/lib/word-entry";

const SOURCE_LABEL: Record<ReviewWord["source"], string> = { DICT: "Từ điển", API: "API", AI: "AI" };
const input =
  "w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-gray-300 focus:ring-2 focus:ring-blue-500";

const emptySense = (): WordSense => ({ pos: "", meaningVi: "", definitionEn: "", examples: [{ en: "", vi: "" }, { en: "", vi: "" }] });

/** Senses to edit: stored ones, or one built from the old flat fields. */
function initialSenses(word: ReviewWord): WordSense[] {
  if (word.senses.length) return word.senses.map((s) => ({ ...s, examples: [0, 1].map((i) => s.examples[i] ?? { en: "", vi: "" }) }));
  return [
    {
      pos: word.pos ?? "",
      meaningVi: word.meaningVi,
      definitionEn: word.definitionEn ?? "",
      examples: [{ en: word.example ?? "", vi: "" }, { en: "", vi: "" }],
    },
  ];
}

export function WordReviewCard({ word }: { word: ReviewWord }) {
  const router = useRouter();
  const toast = useToast();
  const [senses, setSenses] = useState<WordSense[]>(() => initialSenses(word));
  const [ipa, setIpa] = useState(word.ipa ?? "");
  const [busy, setBusy] = useState<"save" | "approve" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const approved = word.verified && word.reportedCount === 0;

  const change = (next: WordSense[]) => {
    setSenses(next);
    setDirty(true);
  };
  const patchSense = (i: number, patch: Partial<WordSense>) => change(senses.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const patchExample = (i: number, k: number, field: "en" | "vi", value: string) =>
    patchSense(i, { examples: senses[i].examples.map((e, j) => (j === k ? { ...e, [field]: value } : e)) });

  async function submit(kind: "save" | "approve") {
    setError(null);
    const body = { ...(dirty || kind === "save" ? { ipa, senses } : {}), ...(kind === "approve" ? { verified: true as const } : {}) };
    const parsed = wordReviewSchema.safeParse(body);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
      return;
    }
    setBusy(kind);
    try {
      const res = await fetch(`/api/admin/words/${word.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      toast.show(kind === "approve" ? `Đã duyệt “${word.headword}”` : "Đã lưu");
      setDirty(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message || "Lưu thất bại.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="text-lg font-semibold text-gray-900">{word.headword}</p>
        <span className="ml-auto flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">Nguồn: {SOURCE_LABEL[word.source]}</span>
          {word.reportedCount > 0 && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">{word.reportedCount} báo sai</span>
          )}
          <span className={`rounded-full px-2 py-0.5 font-medium ${approved ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {approved ? "Đã duyệt" : "Chưa duyệt"}
          </span>
        </span>
      </div>

      <label className="mt-3 block text-sm font-medium text-gray-700">
        Phiên âm (US)
        <input
          value={ipa}
          onChange={(e) => {
            setIpa(e.target.value);
            setDirty(true);
          }}
          placeholder="/ˈʃaʊər/"
          className={`${input} mt-1 font-mono sm:max-w-xs`}
        />
      </label>

      <ol className="mt-3 space-y-3">
        {senses.map((s, i) => (
          <li key={i} className="space-y-2 rounded-lg bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-700">Nghĩa {i + 1}</span>
              {senses.length > 1 && (
                <button type="button" onClick={() => change(senses.filter((_, j) => j !== i))} className="text-xs font-medium text-red-600 hover:underline">
                  Xóa nghĩa
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
              <input aria-label="Loại từ" placeholder="noun, verb…" value={s.pos} onChange={(e) => patchSense(i, { pos: e.target.value })} className={input} />
              <input aria-label="Nghĩa tiếng Việt" placeholder="Nghĩa tiếng Việt" value={s.meaningVi} onChange={(e) => patchSense(i, { meaningVi: e.target.value })} className={input} />
            </div>
            <input aria-label="Định nghĩa tiếng Anh" placeholder="English definition" value={s.definitionEn} onChange={(e) => patchSense(i, { definitionEn: e.target.value })} className={input} />
            {s.examples.map((ex, k) => (
              <div key={k} className="grid gap-2 sm:grid-cols-2">
                <input aria-label={`Ví dụ ${k + 1}`} placeholder={`Ví dụ ${k + 1} (tiếng Anh)`} value={ex.en} onChange={(e) => patchExample(i, k, "en", e.target.value)} className={input} />
                <input aria-label={`Dịch ví dụ ${k + 1}`} placeholder="Bản dịch tiếng Việt" value={ex.vi} onChange={(e) => patchExample(i, k, "vi", e.target.value)} className={input} />
              </div>
            ))}
          </li>
        ))}
      </ol>
      {senses.length < 4 && (
        <button type="button" onClick={() => change([...senses, emptySense()])} className="mt-2 text-sm font-medium text-blue-600 hover:underline">
          + Thêm nghĩa
        </button>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => submit("save")}
          disabled={!!busy || !dirty}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
        >
          {busy === "save" ? "Đang lưu..." : "Lưu"}
        </button>
        <button
          type="button"
          onClick={() => submit("approve")}
          disabled={!!busy || (approved && !dirty)}
          className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
        >
          {busy === "approve" ? "Đang duyệt..." : "Duyệt"}
        </button>
      </div>
    </li>
  );
}
