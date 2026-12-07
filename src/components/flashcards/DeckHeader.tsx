"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { BackLink } from "@/components/ui/BackLink";

export function DeckHeader({ id, name, cardCount }: { id: string; name: string; cardCount: number }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function rename() {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("Vui lòng nhập tên deck.");
      return;
    }
    if (trimmed === name) {
      setEditing(false);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/decks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Không đổi được tên.");
        return;
      }
      setEditing(false);
      toast.show("Đã đổi tên deck");
      router.refresh();
    } catch {
      setError("Không đổi được tên.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/decks/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.show(data.error ?? "Không xóa được deck.", "error");
        return;
      }
      toast.show("Đã xóa deck");
      router.replace("/flashcards");
      router.refresh();
    } catch {
      toast.show("Không xóa được deck.", "error");
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  return (
    <div>
      <BackLink href="/flashcards">Tất cả deck</BackLink>

      {editing ? (
        <div className="mt-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void rename();
                if (e.key === "Escape") setEditing(false);
              }}
              maxLength={60}
              aria-label="Tên deck"
              className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-lg font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={rename}
                disabled={busy}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Lưu
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraft(name);
                  setError("");
                }}
                className="rounded-lg px-4 py-2 text-sm text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
              >
                Hủy
              </button>
            </div>
          </div>
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 truncate text-2xl font-semibold text-gray-900 sm:text-3xl">{name}</h1>
          <span className="text-sm text-gray-500">{cardCount} từ</span>
          <div className="ml-auto flex gap-2">
            <Link
              href={`/flashcards/${id}/review`}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Ôn tập
            </Link>
            <button
              type="button"
              onClick={() => {
                setDraft(name);
                setEditing(true);
              }}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
            >
              Đổi tên
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg px-3 py-1.5 text-sm text-red-600 ring-1 ring-red-200 hover:bg-red-50"
            >
              Xóa deck
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Xóa deck?"
        message={
          <>
            Deck <strong>{name}</strong> và toàn bộ {cardCount} từ trong deck sẽ bị xóa vĩnh viễn.
          </>
        }
        confirmLabel="Xóa deck"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
