"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartExamButton({
  examId,
  resume,
  inline = false,
  label,
}: {
  examId: string;
  resume: boolean;
  /** The attempt is shown on the current page (refresh) instead of the take page. */
  inline?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/exams/${examId}/start`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Không bắt đầu được bài thi.");
        setBusy(false);
        return;
      }
      if (inline) router.refresh();
      else router.push(`/exams/${examId}/take`);
    } catch {
      setError("Không bắt đầu được bài thi.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="w-full rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
      >
        {busy ? "Đang chuẩn bị..." : resume ? "Tiếp tục làm bài" : (label ?? "Bắt đầu")}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
