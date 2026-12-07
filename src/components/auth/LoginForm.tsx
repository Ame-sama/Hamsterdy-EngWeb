"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/auth/Field";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { AlertCircleIcon, CheckCircleIcon, SpinnerIcon } from "@/components/ui/Icons";
import { loginSchema, MSG } from "@/lib/validation/auth";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Correct password but the email isn't verified yet: switch to the code step.
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] ??= issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.needsVerification && data.email) {
          setVerifyEmail(data.email);
          return;
        }
        setFieldErrors(data.fieldErrors ?? {});
        setError(data.error ?? MSG.serverError);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError(MSG.serverError);
    } finally {
      setLoading(false);
    }
  }

  if (verifyEmail) {
    return (
      <div className="space-y-4">
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertCircleIcon size={18} className="mt-0.5 text-amber-600" />
          <span>{MSG.needsVerification}</span>
        </div>
        <VerifyEmailForm email={verifyEmail} next={next} sendOnMount />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {notice && !error && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircleIcon size={18} className="mt-0.5 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200">
          <AlertCircleIcon size={18} className="mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}
      <Field
        label="Email hoặc tên đăng nhập"
        name="identifier"
        autoComplete="username"
        placeholder="example@email.com"
        value={identifier}
        onChange={setIdentifier}
        error={fieldErrors.identifier}
      />
      <Field
        label="Mật khẩu"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Nhập mật khẩu"
        value={password}
        onChange={setPassword}
        error={fieldErrors.password}
      />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-semibold text-sky-600 hover:text-sky-700 hover:underline">
          Quên mật khẩu?
        </Link>
      </div>
      <button
        type="submit"
        disabled={loading}
        className="ease-pro flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <SpinnerIcon size={16} />}
        <span>{loading ? "Đang đăng nhập..." : "Đăng nhập"}</span>
      </button>
    </form>
  );
}
