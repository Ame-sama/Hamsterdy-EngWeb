import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NewDeckForm } from "@/components/flashcards/NewDeckForm";
import { LayersIcon } from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth";
import { listDecks } from "@/lib/flashcards";

export const metadata: Metadata = { title: "Flashcard" };

async function DeckGrid() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/flashcards");
  const decks = await listDecks(user.id);

  if (!decks.length) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-slate-900/8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
          <LayersIcon size={22} />
        </span>
        <p className="mt-3 font-display font-bold text-slate-900">Bạn chưa có deck nào</p>
        <p className="mt-1 text-sm text-slate-500">
          Tạo deck ở trên, hoặc bấm vào một từ trong phụ đề bài học để lưu từ mới.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map((d) => (
        <li key={d.id}>
          <Link
            href={`/flashcards/${d.id}`}
            className="ease-pro flex h-full flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-300"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="truncate font-display text-base font-bold text-slate-900">{d.name}</h2>
              <LayersIcon size={16} className="mt-0.5 shrink-0 text-slate-400" />
            </div>
            <div className="mt-4 flex items-center gap-3 text-sm">
              <span className="font-mono text-xs font-medium text-slate-600">{d.cardCount} từ</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                  d.dueToday ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {d.dueToday} cần ôn hôm nay
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function FlashcardsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Flashcard</h1>
      <p className="mt-1 text-sm text-slate-600">Ôn tập từ vựng thông minh bằng thuật toán lặp lại ngắt quãng.</p>
      <div className="mt-5 mb-6">
        <NewDeckForm />
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        }
      >
        <DeckGrid />
      </Suspense>
    </main>
  );
}
