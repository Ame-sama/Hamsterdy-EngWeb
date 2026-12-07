"use client";

import { useState } from "react";
import { Field } from "@/components/auth/Field";
import { Notice } from "@/components/profile/Notice";
import { firstErrors, sendJson } from "@/components/profile/request";
import { passwordChangeSchema } from "@/lib/validation/profile";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function PasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsed = passwordChangeSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(firstErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    setLoading(true);
    const res = await sendJson<{ message: string }>("/api/profile/password", "POST", parsed.data);
    setLoading(false);
    if (!res.ok) {
      setFieldErrors(res.fieldErrors);
      if (!Object.keys(res.fieldErrors).length) setNotice({ kind: "error", text: res.error });
      return;
    }
    setForm(EMPTY);
    setNotice({ kind: "success", text: res.data.message });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Đổi mật khẩu</h2>
        <p className="text-sm text-gray-500">Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.</p>
      </div>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      <Field label="Mật khẩu hiện tại" name="currentPassword" type="password" autoComplete="current-password"
        value={form.currentPassword} onChange={set("currentPassword")} error={fieldErrors.currentPassword} />
      <Field label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password"
        value={form.newPassword} onChange={set("newPassword")} error={fieldErrors.newPassword} />
      <Field label="Xác nhận mật khẩu mới" name="confirmPassword" type="password" autoComplete="new-password"
        value={form.confirmPassword} onChange={set("confirmPassword")} error={fieldErrors.confirmPassword} />
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {loading ? "Đang đổi..." : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
