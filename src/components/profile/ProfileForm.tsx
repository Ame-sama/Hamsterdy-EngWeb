"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/auth/Field";
import { Notice } from "@/components/profile/Notice";
import { firstErrors, sendJson } from "@/components/profile/request";
import { FOCUS_SKILLS, LEVELS, profileSchema } from "@/lib/validation/profile";

const selectClass =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

export function ProfileForm({
  initial,
}: {
  initial: { fullName: string; level: string; focusSkill: string };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(firstErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    setLoading(true);
    const res = await sendJson<{ message: string }>("/api/profile", "PATCH", parsed.data);
    setLoading(false);
    if (!res.ok) {
      setFieldErrors(res.fieldErrors);
      setNotice({ kind: "error", text: res.error });
      return;
    }
    setNotice({ kind: "success", text: res.data.message });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Thông tin cá nhân</h2>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      <Field
        label="Họ tên"
        name="fullName"
        autoComplete="name"
        value={form.fullName}
        onChange={(v) => setForm((f) => ({ ...f, fullName: v }))}
        error={fieldErrors.fullName}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="level" className="block text-sm font-medium text-gray-700">
            Trình độ
          </label>
          <select
            id="level"
            value={form.level}
            onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
            className={selectClass}
          >
            <option value="">Chưa chọn</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="focusSkill" className="block text-sm font-medium text-gray-700">
            Kỹ năng muốn tập trung
          </label>
          <select
            id="focusSkill"
            value={form.focusSkill}
            onChange={(e) => setForm((f) => ({ ...f, focusSkill: e.target.value }))}
            className={selectClass}
          >
            <option value="">Chưa chọn</option>
            {Object.entries(FOCUS_SKILLS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {loading ? "Đang lưu..." : "Lưu thay đổi"}
      </button>
    </form>
  );
}
