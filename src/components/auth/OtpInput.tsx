"use client";

import { useRef } from "react";
import { AlertCircleIcon } from "@/components/ui/Icons";

const LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  error,
  label = "Mã xác minh 6 chữ số",
}: {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  label?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");

  function focusAt(index: number) {
    const clamped = Math.max(0, Math.min(LENGTH - 1, index));
    refs.current[clamped]?.focus();
    refs.current[clamped]?.select();
  }

  function setDigit(index: number, char: string) {
    const clean = char.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }
    // Handle multi-digit paste or autocomplete into single cell
    if (clean.length > 1) {
      const nextArr = [...digits];
      for (let offset = 0; offset < clean.length && index + offset < LENGTH; offset++) {
        nextArr[index + offset] = clean[offset];
      }
      onChange(nextArr.join(""));
      focusAt(Math.min(LENGTH - 1, index + clean.length));
      return;
    }
    const nextArr = [...digits];
    nextArr[index] = clean;
    onChange(nextArr.join(""));
    if (index < LENGTH - 1) focusAt(index + 1);
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (digits[index]) {
        e.preventDefault();
        setDigit(index, "");
      } else if (index > 0) {
        e.preventDefault();
        focusAt(index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusAt(index - 1);
    } else if (e.key === "ArrowRight" && index < LENGTH - 1) {
      e.preventDefault();
      focusAt(index + 1);
    }
  }

  function onPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusAt(Math.min(LENGTH - 1, pasted.length));
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex items-center justify-between gap-2" role="group" aria-label={label}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={LENGTH}
            value={digit}
            aria-label={`Chữ số thứ ${i + 1}`}
            aria-invalid={!!error}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.currentTarget.select()}
            className={`ease-pro h-12 w-full min-w-0 rounded-xl border bg-white text-center font-mono text-lg font-bold text-slate-900 transition duration-150 focus:outline-none focus:ring-2 sm:h-13 ${
              error
                ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 hover:border-slate-400 focus:border-sky-600 focus:ring-sky-500/20"
            }`}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <AlertCircleIcon size={14} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
