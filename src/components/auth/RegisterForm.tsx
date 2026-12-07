"use client";

import { useState } from "react";
import { Field } from "@/components/auth/Field";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { AlertCircleIcon, SpinnerIcon } from "@/components/ui/Icons";
import { MSG, registerSchema } from "@/lib/validation/auth";

const EMPTY = { fullName: "", username: "", email: "", phone: "", password: "", confirmPassword: "" };

export function RegisterForm() {
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Set once the account is created: show the code step.
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((fe) => ({ ...fe, [key]: "" }));
  };

  const confirmMismatch =
    form.confirmPassword.length > 0 && form.password !== form.confirmPassword
      ? "Mật khẩu xác nhận chưa khớp."
      : undefined;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] ??= issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        else setError(data.error ?? MSG.serverError);
        return;
      }
      setPendingEmail(data.email ?? parsed.data.email);
    } catch {
      setError(MSG.serverError);
    } finally {
      setLoading(false);
    }
  }

  if (pendingEmail) return <VerifyEmailForm email={pendingEmail} />;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200">
          <AlertCircleIcon size={18} className="mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Họ và tên"
          name="fullName"
          autoComplete="name"
          placeholder="Nguyễn Văn A"
          value={form.fullName}
          onChange={set("fullName")}
          error={fieldErrors.fullName}
        />
        <Field
          label="Tên đăng nhập"
          name="username"
          autoComplete="username"
          placeholder="nguyenvana"
          hint="3–20 ký tự: chữ thường, số, _"
          value={form.username}
          onChange={set("username")}
          error={fieldErrors.username}
        />
      </div>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="example@email.com"
        value={form.email}
        onChange={set("email")}
        error={fieldErrors.email}
      />
      <Field
        label="Số điện thoại"
        name="phone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="0901234567"
        value={form.phone}
        onChange={set("phone")}
        error={fieldErrors.phone}
      />
      <div className="space-y-2">
        <Field
          label="Mật khẩu"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Tối thiểu 6 ký tự"
          value={form.password}
          onChange={set("password")}
          error={fieldErrors.password}
        />
        <PasswordStrength password={form.password} />
      </div>
      <Field
        label="Xác nhận mật khẩu"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="Nhập lại mật khẩu"
        value={form.confirmPassword}
        onChange={set("confirmPassword")}
        error={fieldErrors.confirmPassword || confirmMismatch}
      />
      <button
        type="submit"
        disabled={loading}
        className="ease-pro flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <SpinnerIcon size={16} />}
        <span>{loading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</span>
      </button>
    </form>
  );
}
