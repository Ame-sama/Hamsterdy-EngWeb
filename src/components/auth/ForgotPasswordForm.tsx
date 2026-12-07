"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/auth/Field";
import { OtpInput } from "@/components/auth/OtpInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { useCooldown } from "@/components/auth/VerifyEmailForm";
import { AlertCircleIcon, ArrowLeftIcon, CheckCircleIcon, SpinnerIcon } from "@/components/ui/Icons";
import { emailOnlySchema, MSG, resetPasswordSchema } from "@/lib/validation/auth";

function firstErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errs: Record<string, string> = {};
  for (const i of issues) errs[String(i.path[0])] ??= i.message;
  return errs;
}

/** Step 1: email → code is sent. Step 2: code + new password. */
export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [form, setForm] = useState({ email: "", code: "", password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const cooldown = useCooldown(0);

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: key === "code" ? value.replace(/\D/g, "") : value }));
    if (fieldErrors[key]) setFieldErrors((fe) => ({ ...fe, [key]: "" }));
  };

  const confirmMismatch =
    form.confirmPassword.length > 0 && form.password !== form.confirmPassword
      ? "Mật khẩu xác nhận chưa khớp."
      : undefined;

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json().catch(() => ({})) };
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setFieldErrors({});
    const parsed = emailOnlySchema.safeParse({ email: form.email });
    if (!parsed.success) {
      setFieldErrors(firstErrors(parsed.error.issues));
      return;
    }
    setLoading(true);
    try {
      const { ok, data } = await post("/api/auth/forgot-password", parsed.data);
      if (!ok) {
        setError(data.error ?? MSG.serverError);
        return;
      }
      setInfo(data.message ?? MSG.codeSent);
      setStep("reset");
      cooldown.start();
    } catch {
      setError(MSG.serverError);
    } finally {
      setLoading(false);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    const parsed = resetPasswordSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(firstErrors(parsed.error.issues));
      return;
    }
    setLoading(true);
    try {
      const { ok, data } = await post("/api/auth/reset-password", parsed.data);
      if (!ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        else setError(data.error ?? MSG.serverError);
        return;
      }
      router.replace("/login?reset=1");
      router.refresh();
    } catch {
      setError(MSG.serverError);
    } finally {
      setLoading(false);
    }
  }

  const buttonClass =
    "ease-pro flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <form onSubmit={step === "email" ? sendCode : reset} noValidate className="space-y-4">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200">
          <AlertCircleIcon size={18} className="mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}
      {step === "email" ? (
        <>
          <p className="text-sm leading-6 text-slate-600">
            Nhập email đã đăng ký, chúng tôi sẽ gửi mã 6 số để đặt lại mật khẩu.
          </p>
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
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading && <SpinnerIcon size={16} />}
            <span>{loading ? "Đang gửi mã..." : "Gửi mã xác minh"}</span>
          </button>
        </>
      ) : (
        <>
          {info && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircleIcon size={18} className="mt-0.5 text-emerald-600" />
              <span>{info}</span>
            </div>
          )}
          <OtpInput value={form.code} onChange={set("code")} error={fieldErrors.code} />
          <div className="space-y-2">
            <Field
              label="Mật khẩu mới"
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
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            value={form.confirmPassword}
            onChange={set("confirmPassword")}
            error={fieldErrors.confirmPassword || confirmMismatch}
          />
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading && <SpinnerIcon size={16} />}
            <span>{loading ? "Đang đặt lại..." : "Đặt lại mật khẩu"}</span>
          </button>
          <button
            type="button"
            onClick={() => void sendCode()}
            disabled={cooldown.left > 0 || loading}
            className="min-h-[40px] w-full text-center text-sm font-semibold text-sky-600 transition hover:text-sky-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
          >
            {cooldown.left > 0 ? `Gửi lại mã sau ${cooldown.left} giây` : "Gửi lại mã"}
          </button>
        </>
      )}
      <div className="pt-1 text-center">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeftIcon size={15} />
          <span>Quay lại đăng nhập</span>
        </Link>
      </div>
    </form>
  );
}
