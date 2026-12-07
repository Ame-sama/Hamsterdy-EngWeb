"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";

type DeckOption = { id: string; name: string };

const LAST_DECK_KEY = "engweb.lastDeck";
// Shared across popups on the page so the list isn't refetched for every word.
let decksPromise: Promise<DeckOption[]> | null = null;

function loadDecks(): Promise<DeckOption[]> {
  decksPromise ??= fetch("/api/decks")
    .then(async (res) => {
      if (!res.ok) throw new Error();
      const data = await res.json();
      return (data.decks as DeckOption[]).map((d) => ({ id: d.id, name: d.name }));
    })
    .catch((err) => {
      decksPromise = null;
      throw err;
    });
  return decksPromise;
}

function readLastDeck(): string | null {
  try {
    return localStorage.getItem(LAST_DECK_KEY);
  } catch {
    return null;
  }
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export function SaveToDeck({
  headword,
  sentence,
  lessonId,
}: {
  headword: string;
  sentence?: string;
  lessonId?: string;
}) {
  const toast = useToast();
  const [decks, setDecks] = useState<DeckOption[] | null>(null);
  const [deckId, setDeckId] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadDecks()
      .then((list) => {
        if (!active) return;
        setDecks(list);
        const last = readLastDeck();
        setDeckId(list.find((d) => d.id === last)?.id ?? list[0]?.id ?? "");
        if (!list.length) setCreating(true);
      })
      .catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, []);

  async function createDeck() {
    const name = newName.trim();
    if (!name) {
      setError("Vui lòng nhập tên deck.");
      return;
    }
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/decks", { name }).catch(() => ({ ok: false, data: {} }));
    setBusy(false);
    if (!ok) {
      setError(data.error ?? "Không tạo được deck.");
      return;
    }
    const deck = { id: data.deck.id as string, name: data.deck.name as string };
    const next = [...(decks ?? []), deck];
    decksPromise = Promise.resolve(next);
    setDecks(next);
    setDeckId(deck.id);
    setCreating(false);
    setNewName("");
  }

  async function save() {
    if (!deckId) return;
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/cards", {
      headword,
      deckId,
      contextSentence: sentence?.slice(0, 500) || undefined,
      sourceLessonId: lessonId,
    }).catch(() => ({ ok: false, data: {} }));
    setBusy(false);
    if (!ok) {
      setError(data.error ?? "Không lưu được từ.");
      return;
    }
    try {
      localStorage.setItem(LAST_DECK_KEY, deckId);
    } catch {}
    toast.show("Đã lưu");
  }

  if (loadError) {
    return <p className="text-xs text-red-600">Không tải được danh sách deck.</p>;
  }
  if (!decks) {
    return <div className="h-9 animate-pulse rounded-lg bg-gray-100" aria-label="Đang tải deck" />;
  }

  return (
    <div className="space-y-2 rounded-lg bg-gray-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Lưu vào deck</p>

      {creating ? (
        <div className="flex gap-2">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void createDeck();
              if (e.key === "Escape" && decks.length) {
                e.stopPropagation();
                setCreating(false);
              }
            }}
            maxLength={60}
            placeholder="Tên deck mới"
            aria-label="Tên deck mới"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <button
            type="button"
            onClick={createDeck}
            disabled={busy}
            className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-900 disabled:opacity-50"
          >
            Tạo
          </button>
          {decks.length > 0 && (
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-1 text-sm text-gray-500 hover:text-gray-800"
            >
              Hủy
            </button>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <select
            value={deckId}
            onChange={(e) => setDeckId(e.target.value)}
            aria-label="Chọn deck"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
          >
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={save}
            disabled={busy || !deckId}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      )}

      {!creating && (
        <button
          type="button"
          onClick={() => {
            setCreating(true);
            setError("");
          }}
          className="text-xs font-medium text-blue-600 hover:underline"
        >
          + Tạo deck mới
        </button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
