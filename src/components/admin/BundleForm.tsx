"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import type { BundleOption, BundleOptions } from "@/lib/admin-content";
import { LEVELS } from "@/lib/taxonomy";
import { bundleInputSchema } from "@/lib/validation/admin";

const input =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

type Values = {
  title: string;
  type: string;
  level: string;
  listeningExamId: string;
  readingExamId: string;
  writingPromptId: string;
  writingMin: string;
  speakingTopicId: string;
  speakingMin: string;
};

export type BundleInitial = Omit<Values, "writingMin" | "speakingMin"> & { writingMin: number; speakingMin: number };

function PartSelect({
  id,
  label,
  value,
  options,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: BundleOption[];
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <select id={id} value={value} onChange={onChange} className={input} aria-invalid={!!error}>
        <option value="">— Chọn —</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.title}
            {o.level ? ` (${o.level})` : ""}
          </option>
        ))}
      </select>
      {options.length === 0 && <p className="mt-1 text-xs text-amber-700">Chưa có nội dung phù hợp, hãy tạo trước.</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function BundleForm({ bundleId, initial, options }: { bundleId?: string; initial?: BundleInitial; options: BundleOptions }) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<Values>(
    initial
      ? { ...initial, writingMin: String(initial.writingMin), speakingMin: String(initial.speakingMin) }
      : {
          title: "",
          type: "IELTS",
          level: "",
          listeningExamId: "",
          readingExamId: "",
          writingPromptId: "",
          writingMin: "40",
          speakingTopicId: "",
          speakingMin: "5",
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = bundleInputSchema.safeParse({ ...values, writingMin: num(values.writingMin), speakingMin: num(values.speakingMin) });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await fetch(bundleId ? `/api/admin/bundles/${bundleId}` : "/api/admin/bundles", {
        method: bundleId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? { form: data.error ?? "Lưu thất bại." });
        return;
      }
      toast.show(bundleId ? "Đã lưu bộ đề" : "Đã tạo bộ đề");
      router.push("/admin/bundles");
      router.refresh();
    } catch {
      setErrors({ form: "Lưu thất bại." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      {errors.form && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors.form}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_140px_140px]">
        <div>
          <label htmlFor="b-title" className="mb-1 block text-sm font-medium text-gray-700">
            Tên bộ đề
          </label>
          <input id="b-title" value={values.title} onChange={set("title")} className={input} aria-invalid={!!errors.title} />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="b-type" className="mb-1 block text-sm font-medium text-gray-700">
            Dạng
          </label>
          <select id="b-type" value={values.type} onChange={set("type")} className={input}>
            <option value="IELTS">IELTS (band)</option>
            <option value="QUIZ">Quiz (%)</option>
          </select>
        </div>
        <div>
          <label htmlFor="b-level" className="mb-1 block text-sm font-medium text-gray-700">
            Cấp độ
          </label>
          <select id="b-level" value={values.level} onChange={set("level")} className={input}>
            <option value="">Không ghi</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold text-gray-900">4 phần thi (bắt buộc đủ)</legend>
        <PartSelect id="b-l" label="1. Nghe: đề thi Nghe" value={values.listeningExamId} options={options.listening} error={errors.listeningExamId} onChange={set("listeningExamId")} />
        <PartSelect id="b-r" label="2. Đọc: đề thi Đọc" value={values.readingExamId} options={options.reading} error={errors.readingExamId} onChange={set("readingExamId")} />
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <PartSelect id="b-w" label="3. Viết: đề Viết" value={values.writingPromptId} options={options.writing} error={errors.writingPromptId} onChange={set("writingPromptId")} />
          <div>
            <label htmlFor="b-wmin" className="mb-1 block text-sm font-medium text-gray-700">
              Phút
            </label>
            <input id="b-wmin" type="number" min={5} max={120} value={values.writingMin} onChange={set("writingMin")} className={input} />
            {errors.writingMin && <p className="mt-1 text-sm text-red-600">{errors.writingMin}</p>}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <PartSelect id="b-s" label="4. Nói: chủ đề" value={values.speakingTopicId} options={options.speaking} error={errors.speakingTopicId} onChange={set("speakingTopicId")} />
          <div>
            <label htmlFor="b-smin" className="mb-1 block text-sm font-medium text-gray-700">
              Phút
            </label>
            <input id="b-smin" type="number" min={2} max={30} value={values.speakingMin} onChange={set("speakingMin")} className={input} />
            {errors.speakingMin && <p className="mt-1 text-sm text-red-600">{errors.speakingMin}</p>}
          </div>
        </div>
      </fieldset>
      <p className="text-xs text-gray-500">Thời gian phần Nghe và Đọc lấy theo thời lượng của từng đề thi.</p>

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {busy ? "Đang lưu..." : bundleId ? "Lưu bộ đề" : "Tạo bộ đề"}
      </button>
    </form>
  );
}
