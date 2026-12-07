"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Markdown } from "@/components/Markdown";
import { useToast } from "@/components/ui/Toast";
import { LEVELS } from "@/lib/taxonomy";
import { writingPromptInputSchema } from "@/lib/validation/admin";
import { WRITING_KIND_LABEL } from "@/lib/writing-shared";

const input =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

type Values = {
  title: string;
  level: string;
  kind: string;
  prompt: string;
  minWords: string;
  maxWords: string;
  sampleAnswer: string;
  rubric: string;
};

export type WritingPromptInitial = Omit<Values, "minWords" | "maxWords"> & { minWords: number; maxWords: number };

const EMPTY: Values = { title: "", level: "B1", kind: "EMAIL", prompt: "", minWords: "120", maxWords: "180", sampleAnswer: "", rubric: "" };

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function WritingPromptForm({ promptId, initial }: { promptId?: string; initial?: WritingPromptInitial }) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<Values>(
    initial ? { ...initial, minWords: String(initial.minWords), maxWords: String(initial.maxWords) } : EMPTY
  );
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = writingPromptInputSchema.safeParse({ ...values, minWords: num(values.minWords), maxWords: num(values.maxWords) });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await fetch(promptId ? `/api/admin/writing/${promptId}` : "/api/admin/writing", {
        method: promptId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? { form: data.error ?? "Lưu thất bại." });
        return;
      }
      toast.show(promptId ? "Đã lưu đề Viết" : "Đã tạo đề Viết");
      router.push("/admin/writing");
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
      <Field id="w-title" label="Tên đề" error={errors.title}>
        <input id="w-title" value={values.title} onChange={set("title")} className={input} aria-invalid={!!errors.title} />
      </Field>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field id="w-level" label="Cấp độ" error={errors.level}>
          <select id="w-level" value={values.level} onChange={set("level")} className={input}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field id="w-kind" label="Dạng bài" error={errors.kind}>
          <select id="w-kind" value={values.kind} onChange={set("kind")} className={input}>
            {Object.entries(WRITING_KIND_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="w-min" label="Số từ tối thiểu" error={errors.minWords}>
          <input id="w-min" type="number" min={10} max={2000} value={values.minWords} onChange={set("minWords")} className={input} />
        </Field>
        <Field id="w-max" label="Số từ tối đa" error={errors.maxWords}>
          <input id="w-max" type="number" min={10} max={3000} value={values.maxWords} onChange={set("maxWords")} className={input} />
        </Field>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Đề bài (Markdown)</span>
          <div role="tablist" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`px-3 py-1 text-xs font-medium ${tab === t ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
              >
                {t === "write" ? "Viết" : "Xem trước"}
              </button>
            ))}
          </div>
        </div>
        {tab === "write" ? (
          <textarea
            aria-label="Đề bài Markdown"
            rows={10}
            value={values.prompt}
            onChange={set("prompt")}
            className={`${input} font-mono`}
            aria-invalid={!!errors.prompt}
          />
        ) : (
          <div className="min-h-40 rounded-lg border border-gray-200 p-4">
            {values.prompt.trim() ? <Markdown>{values.prompt}</Markdown> : <p className="text-sm text-gray-400">Chưa có nội dung.</p>}
          </div>
        )}
        {errors.prompt && <p className="mt-1 text-sm text-red-600">{errors.prompt}</p>}
      </div>

      <Field id="w-rubric" label="Ghi chú chấm cho AI (tùy chọn)" error={errors.rubric}>
        <textarea
          id="w-rubric"
          rows={3}
          value={values.rubric}
          onChange={set("rubric")}
          placeholder="Ví dụ: Bài phải có lời chào, 3 ý trong đề và lời kết."
          className={input}
        />
      </Field>
      <Field id="w-sample" label="Bài mẫu (tùy chọn)" error={errors.sampleAnswer}>
        <textarea id="w-sample" rows={6} value={values.sampleAnswer} onChange={set("sampleAnswer")} className={input} />
      </Field>

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {busy ? "Đang lưu..." : promptId ? "Lưu đề Viết" : "Tạo đề Viết"}
      </button>
    </form>
  );
}
