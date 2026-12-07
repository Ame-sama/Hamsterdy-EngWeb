"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

type Impact = { resultCount: number; inProgress: number };

export function DeleteExamButton({ examId, title, redirectTo }: { examId: string; title: string; redirectTo?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [impact, setImpact] = useState<Impact | null>(null);
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}/impact`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setImpact(data);
    } catch (err) {
      toast.show((err as Error).message || "Không kiểm tra được dữ liệu liên quan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      toast.show("Đã xóa đề thi");
      setImpact(null);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast.show((err as Error).message || "Xóa thất bại.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
      >
        Xóa
      </button>
      <ConfirmDialog
        open={!!impact}
        title="Xóa đề thi?"
        message={
          <div className="space-y-2">
            {!!impact?.resultCount && (
              <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 font-medium text-amber-900 ring-1 ring-amber-200">
                Đề thi này đã có {impact.resultCount} bài nộp. Học viên sẽ không xem lại được đáp án chi tiết của các bài này.
              </p>
            )}
            <p>
              Đề <strong>{title}</strong>
              {impact?.inProgress ? ` và ${impact.inProgress} bài đang làm dở` : ""} sẽ bị xóa vĩnh viễn.
            </p>
          </div>
        }
        confirmLabel="Xóa"
        danger
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setImpact(null)}
      />
    </>
  );
}
