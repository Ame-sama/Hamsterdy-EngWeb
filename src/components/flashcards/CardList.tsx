"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

export type CardRow = {
  id: string;
  headword: string;
  ipa?: string;
  pos?: string;
  meaningVi?: string;
  contextSentence?: string;
  status: string;
  isDue: boolean;
  dueText: string;
};

const STATUS_LABEL: Record<string, string> = {
  NEW: "Mới",
  LEARNING: "Đang học",
  MASTERED: "Đã thuộc",
};

/** Run requests with limited concurrency; returns error messages of failures. */
async function runAll(ids: string[], request: (id: string) => Promise<Response>): Promise<string[]> {
  const errors: string[] = [];
  const queue = [...ids];
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      try {
        const res = await request(id);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          errors.push(data.error ?? "Lỗi không xác định");
        }
      } catch {
        errors.push("Lỗi kết nối");
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, ids.length) }, worker));
  return errors;
}

export function CardList({
  cards,
  otherDecks,
}: {
  cards: CardRow[];
  otherDecks: { id: string; name: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [targetDeck, setTargetDeck] = useState(otherDecks[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const allSelected = cards.length > 0 && selected.size === cards.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  function report(done: number, errors: string[], verb: string) {
    if (done) toast.show(`Đã ${verb} ${done} từ`);
    if (errors.length) {
      const unique = [...new Set(errors)].join("; ");
      toast.show(`${errors.length} từ không ${verb} được: ${unique}`, "error");
    }
  }

  async function moveSelected() {
    if (!targetDeck || !selected.size) return;
    setBusy(true);
    const ids = [...selected];
    const errors = await runAll(ids, (id) =>
      fetch(`/api/cards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deckId: targetDeck }),
      })
    );
    setBusy(false);
    setSelected(new Set());
    report(ids.length - errors.length, errors, "chuyển");
    router.refresh();
  }

  async function deleteSelected() {
    setBusy(true);
    const ids = [...selected];
    const errors = await runAll(ids, (id) => fetch(`/api/cards/${id}`, { method: "DELETE" }));
    setBusy(false);
    setConfirmDelete(false);
    setSelected(new Set());
    report(ids.length - errors.length, errors, "xóa");
    router.refresh();
  }

  if (!cards.length) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-gray-200">
        <p className="font-medium text-gray-900">Deck này chưa có từ nào</p>
        <p className="mt-1 text-sm text-gray-500">Bấm “Thêm từ” để nhập từ vựng, hoặc bấm vào một từ trong bài học để lưu vào deck.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Bulk action bar */}
      <div className="sticky top-14 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 ring-1 ring-gray-200">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? new Set() : new Set(cards.map((c) => c.id)))}
            className="h-4 w-4 rounded border-gray-300"
          />
          {selected.size ? `Đã chọn ${selected.size}` : "Chọn tất cả"}
        </label>

        {selected.size > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {otherDecks.length > 0 ? (
              <>
                <select
                  value={targetDeck}
                  onChange={(e) => setTargetDeck(e.target.value)}
                  aria-label="Deck đích"
                  className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
                >
                  {otherDecks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={moveSelected}
                  disabled={busy}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Chuyển deck
                </button>
              </>
            ) : (
              <span className="text-xs text-gray-500">Tạo thêm deck để chuyển từ</span>
            )}
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
            >
              Xóa
            </button>
          </div>
        )}
      </div>

      <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        {cards.map((c) => (
          <li key={c.id}>
            <label className="flex cursor-pointer gap-3 px-4 py-3 hover:bg-gray-50">
              <input
                type="checkbox"
                checked={selected.has(c.id)}
                onChange={() => toggle(c.id)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-semibold text-gray-900">{c.headword}</span>
                  {c.ipa && <span className="font-mono text-xs text-gray-500">{c.ipa}</span>}
                  {c.pos && <span className="rounded bg-gray-100 px-1.5 text-xs text-gray-600">{c.pos}</span>}
                </div>
                <p className="mt-0.5 text-sm text-gray-700">
                  {c.meaningVi ?? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">Chưa có nghĩa</span>}
                </p>
                {c.contextSentence && (
                  <p className="mt-1 truncate text-xs italic text-gray-500">“{c.contextSentence}”</p>
                )}
              </div>
              <div className="shrink-0 text-right text-xs">
                <p className="text-gray-500">{STATUS_LABEL[c.status] ?? c.status}</p>
                <p className={c.isDue ? "font-medium text-orange-600" : "text-gray-400"}>{c.dueText}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={confirmDelete}
        title="Xóa từ đã chọn?"
        message={`${selected.size} từ sẽ bị xóa khỏi deck, kèm tiến độ ôn tập.`}
        confirmLabel="Xóa"
        danger
        busy={busy}
        onConfirm={deleteSelected}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
