"use client";

import { useState } from "react";
import { DownloadIcon, SpinnerIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/Toast";

export function ExportReportButton() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/report");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error);
      }
      const name = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "bao-cao.xlsx";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.show((err as Error).message || "Xuất báo cáo thất bại.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={busy}
      className="ease-pro inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? <SpinnerIcon size={16} /> : <DownloadIcon size={16} />}
      <span>{busy ? "Đang tạo báo cáo..." : "Xuất báo cáo Excel"}</span>
    </button>
  );
}
