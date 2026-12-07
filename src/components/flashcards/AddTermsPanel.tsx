"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TermForm } from "@/components/flashcards/TermForm";
import { TermImport } from "@/components/flashcards/TermImport";
import { useToast } from "@/components/ui/Toast";

/**
 * "Thêm từ" for a deck: type single words/phrases or import a text file.
 * Opens inline on large screens and as a full-screen sheet on mobile.
 */
export function AddTermsPanel({ deckId, existingTerms, missingCount }: { deckId: string; existingTerms: string[]; missingCount: number }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"single" | "file">("single");
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function fillMissing() {
    setFilling(true);
    try {
      const res = await fetch(`/api/decks/${deckId}/terms/fill-missing`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không điền được nghĩa.");
      toast.show(data.remaining ? `Đã điền ${data.filled} thẻ, còn ${data.remaining} thẻ chưa có nghĩa` : `Đã điền ${data.filled} thẻ`);
      router.refresh();
    } catch (err) {
      toast.show((err as Error).message, "error");
    } finally {
      setFilling(false);
    }
  }

  const tabBtn = (id: "single" | "file", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === id ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          ＋ Thêm từ
        </button>
        {missingCount > 0 && (
          <button
            type="button"
            onClick={() => void fillMissing()}
            disabled={filling}
            className="rounded-lg px-4 py-2 text-sm font-medium text-amber-800 ring-1 ring-amber-300 hover:bg-amber-50 disabled:opacity-50"
          >
            {filling ? "Đang điền..." : `Điền nghĩa còn thiếu (${missingCount})`}
          </button>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white sm:static sm:z-auto sm:mt-4 sm:block sm:rounded-2xl sm:ring-1 sm:ring-gray-200">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:border-0 sm:px-5 sm:pt-5 sm:pb-0">
            <div role="tablist" aria-label="Cách thêm từ" className="inline-flex rounded-xl bg-gray-100 p-1">
              {tabBtn("single", "Nhập từng từ")}
              {tabBtn("file", "Nhập từ file")}
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Đóng" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {tab === "single" ? <TermForm deckId={deckId} /> : <TermImport deckId={deckId} existingTerms={existingTerms} />}
          </div>
        </div>
      )}
    </div>
  );
}
