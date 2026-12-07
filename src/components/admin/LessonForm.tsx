"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Markdown } from "@/components/Markdown";
import { useToast } from "@/components/ui/Toast";
import { defaultSection, defaultSkill, LESSON_SKILLS, LEVELS, SECTION_LABEL, SECTIONS, SKILL_LABEL } from "@/lib/taxonomy";
import { LESSON_TYPES, lessonSchema } from "@/lib/validation/admin";

const TYPE_LABEL: Record<(typeof LESSON_TYPES)[number], string> = {
  VIDEO: "Video",
  STORY: "Truyện",
  READING: "Bài đọc",
  GRAMMAR: "Ngữ pháp",
};

const input =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

type Values = { title: string; lessonType: string; order: string; content: string; section: string; skill: string; level: string };
type Initial = Omit<Values, "order"> & { order: number };

export function LessonForm({
  courseId,
  lessonId,
  initial,
}: {
  courseId: string;
  lessonId?: string;
  initial: Initial;
}) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<Values>({ ...initial, order: String(initial.order) });
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  // Suggest section/skill from the lesson type unless the admin already changed them.
  function changeType(e: React.ChangeEvent<HTMLSelectElement>) {
    const lessonType = e.target.value;
    setValues((v) => ({
      ...v,
      lessonType,
      section: v.section === defaultSection(v.lessonType) ? defaultSection(lessonType) : v.section,
      skill: v.skill === defaultSkill(v.lessonType) ? defaultSkill(lessonType) : v.skill,
    }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = lessonSchema.safeParse({
      ...values,
      order: values.order.trim() === "" ? NaN : Number(values.order),
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await fetch(lessonId ? `/api/admin/lessons/${lessonId}` : `/api/admin/courses/${courseId}/lessons`, {
        method: lessonId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? { form: data.error ?? "Lưu thất bại." });
        return;
      }
      toast.show(lessonId ? "Đã lưu bài học" : "Đã tạo bài học");
      router.push(`/admin/courses/${courseId}`);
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
      <div className="grid gap-4 sm:grid-cols-[1fr_160px_110px]">
        <div>
          <label htmlFor="l-title" className="mb-1 block text-sm font-medium text-gray-700">
            Tên bài học
          </label>
          <input id="l-title" value={values.title} onChange={set("title")} className={input} aria-invalid={!!errors.title} />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="l-type" className="mb-1 block text-sm font-medium text-gray-700">
            Loại bài
          </label>
          <select id="l-type" value={values.lessonType} onChange={changeType} className={input}>
            {LESSON_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="l-order" className="mb-1 block text-sm font-medium text-gray-700">
            Thứ tự
          </label>
          <input
            id="l-order"
            type="number"
            min={0}
            max={9999}
            value={values.order}
            onChange={set("order")}
            className={input}
            aria-invalid={!!errors.order}
          />
          {errors.order && <p className="mt-1 text-sm text-red-600">{errors.order}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="l-section" className="mb-1 block text-sm font-medium text-gray-700">
            Mục hiển thị
          </label>
          <select id="l-section" value={values.section} onChange={set("section")} className={input}>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                {SECTION_LABEL[s]}
              </option>
            ))}
          </select>
          {errors.section && <p className="mt-1 text-sm text-red-600">{errors.section}</p>}
        </div>
        <div>
          <label htmlFor="l-skill" className="mb-1 block text-sm font-medium text-gray-700">
            Kỹ năng
          </label>
          <select id="l-skill" value={values.skill} onChange={set("skill")} className={input}>
            {LESSON_SKILLS.map((s) => (
              <option key={s} value={s}>
                {SKILL_LABEL[s]}
              </option>
            ))}
          </select>
          {errors.skill && <p className="mt-1 text-sm text-red-600">{errors.skill}</p>}
        </div>
        <div>
          <label htmlFor="l-level" className="mb-1 block text-sm font-medium text-gray-700">
            Cấp độ
          </label>
          <select id="l-level" value={values.level} onChange={set("level")} className={input}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          {errors.level && <p className="mt-1 text-sm text-red-600">{errors.level}</p>}
        </div>
      </div>
      <p className="-mt-2 text-xs text-gray-500">
        Mục và kỹ năng được gợi ý theo loại bài; “Giải trí” chỉ hiển thị phim (Video) và truyện.
      </p>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Nội dung (Markdown)</span>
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
            aria-label="Nội dung Markdown"
            rows={16}
            value={values.content}
            onChange={set("content")}
            placeholder={"# Tiêu đề\n\nNội dung bài học viết bằng **Markdown**..."}
            className={`${input} font-mono`}
          />
        ) : (
          <div className="min-h-[18rem] rounded-lg border border-gray-200 bg-white p-4">
            {values.content.trim() ? (
              <Markdown>{values.content}</Markdown>
            ) : (
              <p className="text-sm text-gray-400">Chưa có nội dung để xem trước.</p>
            )}
          </div>
        )}
        {errors.content && <p className="mt-1 text-sm text-red-600">{errors.content}</p>}
        <p className="mt-1 text-xs text-gray-500">
          {lessonId
            ? "Video/audio và phụ đề được quản lý ở các mục bên dưới."
            : "Lưu bài học trước, sau đó có thể thêm video/audio và phụ đề."}
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Đang lưu..." : lessonId ? "Lưu thay đổi" : "Tạo bài học"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/courses/${courseId}`)}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}
