"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { OtpInput } from "@/components/auth/OtpInput";
import { CheckCircleIcon, SpinnerIcon } from "@/components/ui/Icons";
import { MSG, otpCode } from "@/lib/validation/auth";

const COOLDOWN_SEC = 60;

/** Countdown for "send again"; start() restarts it. */
export function useCooldown(initial: number) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return { left, start: () => setLeft(COOLDOWN_SEC) };
}

/**
 * Second step of sign-up: enter the 6-digit code sent to `email`.
 * From the login page no code has been sent yet, so `sendOnMount` asks for one.
 */
export function VerifyEmailForm({
  email,
  next = "/dashboard?welcome=1",
  sendOnMount = false,
}: {
  email: string;
  next?: string;
  sendOnMount?: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const cooldown = useCooldown(sendOnMount ? 0 : COOLDOWN_SEC);
  const sentOnMount = useRef(false);

  async function resend() {
    setError("");
    setInfo("");
    cooldown.start();
    try {
      const res = await fetch("/api/auth/verify-email/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error ?? MSG.serverError);
      else setInfo(`Đã gửi mã mới tới ${email}.`);
    } catch {
      setError(MSG.serverError);
    }
  }

  useEffect(() => {
    if (sendOnMount && !sentOnMount.current) {
      sentOnMount.current = true;
      void resend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendOnMount]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = otpCode.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: parsed.data }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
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

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <p className="text-sm leading-6 text-slate-600">
        Nhập mã 6 số đã gửi tới <strong className="font-semibold text-slate-900">{email}</strong>. Mã có hiệu lực trong 10 phút.
      </p>
      {info && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircleIcon size={18} className="mt-0.5 text-emerald-600" />
          <span>{info}</span>
        </div>
      )}
      <OtpInput value={code} onChange={setCode} error={error} />
      <button
        type="submit"
        disabled={loading}
        className="ease-pro flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <SpinnerIcon size={16} />}
        <span>{loading ? "Đang xác minh..." : "Xác minh tài khoản"}</span>
      </button>
      <button
        type="button"
        onClick={() => void resend()}
        disabled={cooldown.left > 0}
        className="min-h-[40px] w-full text-center text-sm font-semibold text-sky-600 transition hover:text-sky-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
      >
        {cooldown.left > 0 ? `Gửi lại mã sau ${cooldown.left} giây` : "Gửi lại mã xác minh"}
      </button>
    </form>
  );
}
