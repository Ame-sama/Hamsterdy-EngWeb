"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

export const RESULT_WARNING =
  "Bài học này đang có dữ liệu kết quả. Xóa sẽ ảnh hưởng đến lịch sử học viên. Bạn có chắc không?";

type Props = {
  /** e.g. "/api/admin/lessons/123" — `${url}/impact` is checked before confirming. */
  url: string;
  kind: "course" | "lesson";
  name: string;
  /** Where to go after deleting; refreshes the current page when omitted. */
  redirectTo?: string;
  className?: string;
};

type Impact = { resultCount: number; lessonCount?: number };

export function DeleteButton({ url, kind, name, redirectTo, className }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [impact, setImpact] = useState<Impact | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);

  async function open() {
    setChecking(true);
    try {
      const res = await fetch(`${url}/impact`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setImpact(data);
    } catch (err) {
      toast.show((err as Error).message || "Không kiểm tra được dữ liệu liên quan.", "error");
    } finally {
      setChecking(false);
    }
  }

  async function confirm() {
    setBusy(true);
    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      toast.show(kind === "course" ? "Đã xóa khóa học" : "Đã xóa bài học");
      setImpact(null);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast.show((err as Error).message || "Xóa thất bại.", "error");
    } finally {
      setBusy(false);
    }
  }

  const hasResults = !!impact?.resultCount;
  const message = (
    <div className="space-y-2">
      {hasResults && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 font-medium text-amber-900 ring-1 ring-amber-200">
          {RESULT_WARNING}
        </p>
      )}
      <p>
        {kind === "course" ? (
          <>
            Khóa học <strong>{name}</strong>
            {impact?.lessonCount ? ` và ${impact.lessonCount} bài học` : ""} sẽ bị xóa vĩnh viễn.
          </>
        ) : (
          <>
            Bài học <strong>{name}</strong> sẽ bị xóa vĩnh viễn.
          </>
        )}
      </p>
      {hasResults && <p className="text-xs text-gray-500">{impact!.resultCount} kết quả bài thi liên quan.</p>}
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={checking}
        className={
          className ??
          "rounded-lg bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-600 ring-1 ring-rose-200/80 shadow-2xs transition-all duration-150 hover:bg-rose-600 hover:text-white hover:ring-rose-600 hover:shadow-xs disabled:opacity-50"
        }
      >
        {checking ? "Đang kiểm tra..." : "Xóa"}
      </button>
      <ConfirmDialog
        open={!!impact}
        title={kind === "course" ? "Xóa khóa học?" : "Xóa bài học?"}
        message={message}
        confirmLabel="Xóa"
        danger
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setImpact(null)}
      />
    </>
  );
}
