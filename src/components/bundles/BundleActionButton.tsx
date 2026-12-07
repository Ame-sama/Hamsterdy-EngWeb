"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Start/resume a full test, or open its next part; the server says where to go. */
export function BundleActionButton({
  label,
  bundleId,
  attemptId,
  skill,
}: {
  label: string;
  bundleId?: string;
  attemptId?: string;
  skill?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Pages stay mounted (hidden) after navigating away; reset so coming back
  // to this page doesn't show a stuck "preparing" button.
  useEffect(() => () => setBusy(false), []);

  async function go() {
    setBusy(true);
    setError("");
    try {
      const res = bundleId
        ? await fetch(`/api/bundles/${bundleId}/start`, { method: "POST" })
        : await fetch(`/api/bundles/attempts/${attemptId}/parts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ skill }),
          });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không thực hiện được. Vui lòng thử lại.");
      router.push(bundleId ? `/exams/bundles/run/${data.attemptId}` : data.href);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="w-full rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
      >
        {busy ? "Đang chuẩn bị..." : label}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
