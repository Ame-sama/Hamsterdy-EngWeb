"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

type Props = {
  userId: string;
  fullName: string;
  role: "STUDENT" | "ADMIN";
  status: "ACTIVE" | "LOCKED";
  isSelf: boolean;
};

type Body = { action: "lock" } | { action: "unlock" } | { action: "setRole"; role: "STUDENT" | "ADMIN" };

export function UserActions({ userId, fullName, role, status, isSelf }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirmLock, setConfirmLock] = useState(false);

  async function send(body: Body, success: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      toast.show(success);
      setConfirmLock(false);
      router.refresh();
    } catch (err) {
      toast.show((err as Error).message || "Thao tác thất bại.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <select
        aria-label={`Vai trò của ${fullName}`}
        value={role}
        disabled={busy || isSelf}
        title={isSelf ? "Bạn không thể đổi vai trò của chính mình" : undefined}
        onChange={(e) => {
          const next = e.target.value as Props["role"];
          send({ action: "setRole", role: next }, next === "ADMIN" ? "Đã cấp quyền quản trị" : "Đã chuyển thành học viên");
        }}
        className="rounded-lg border-0 bg-white px-2 py-1.5 text-sm text-gray-700 ring-1 ring-gray-300 disabled:opacity-50"
      >
        <option value="STUDENT">Học viên</option>
        <option value="ADMIN">Quản trị</option>
      </select>
      {status === "ACTIVE" ? (
        <button
          type="button"
          onClick={() => setConfirmLock(true)}
          disabled={busy || isSelf}
          title={isSelf ? "Bạn không thể tự khóa tài khoản của mình" : undefined}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
        >
          Khóa
        </button>
      ) : (
        <button
          type="button"
          onClick={() => send({ action: "unlock" }, "Đã mở khóa tài khoản")}
          disabled={busy}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-green-700 ring-1 ring-green-200 hover:bg-green-50 disabled:opacity-50"
        >
          Mở khóa
        </button>
      )}
      <ConfirmDialog
        open={confirmLock}
        title="Khóa tài khoản?"
        message={
          <p>
            <strong>{fullName}</strong> sẽ bị đăng xuất khỏi mọi thiết bị ngay lập tức và không thể đăng nhập cho đến khi được mở khóa.
          </p>
        }
        confirmLabel="Khóa"
        danger
        busy={busy}
        onConfirm={() => send({ action: "lock" }, "Đã khóa tài khoản")}
        onCancel={() => setConfirmLock(false)}
      />
    </div>
  );
}
