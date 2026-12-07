"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

/** Confirm, DELETE `url`, then go to `redirectTo` (or refresh). Server errors are shown as a toast. */
export function SimpleDeleteButton({
  url,
  name,
  message,
  redirectTo,
}: {
  url: string;
  name: string;
  message: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Xóa thất bại.");
      toast.show(`Đã xóa “${name}”`);
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast.show((err as Error).message, "error");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-medium text-red-600 hover:underline">
        Xóa
      </button>
      <ConfirmDialog
        open={open}
        title={`Xóa “${name}”?`}
        message={message}
        confirmLabel="Xóa"
        danger
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
