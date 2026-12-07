import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NewDeckForm } from "@/components/flashcards/NewDeckForm";
import { getCurrentUser } from "@/lib/auth";
import { listDecks } from "@/lib/flashcards";

export const metadata: Metadata = { title: "Flashcard" };

async function DeckGrid() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/flashcards");
  const decks = await listDecks(user.id);

  if (!decks.length) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-gray-200">
        <p className="font-medium text-gray-900">Bạn chưa có deck nào</p>
        <p className="mt-1 text-sm text-gray-500">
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
            className="block h-full rounded-2xl bg-white p-5 ring-1 ring-gray-200 transition hover:shadow-md hover:ring-blue-300"
          >
            <h2 className="truncate font-semibold text-gray-900">{d.name}</h2>
            <div className="mt-3 flex items-center gap-3 text-sm">
              <span className="text-gray-600">{d.cardCount} từ</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  d.dueToday ? "bg-orange-50 text-orange-700" : "bg-gray-100 text-gray-500"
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
      <h1 className="text-2xl font-semibold text-gray-900 sm:text-3xl">Flashcard</h1>
      <div className="mt-4 mb-6">
        <NewDeckForm />
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-200" />
            ))}
          </div>
        }
      >
        <DeckGrid />
      </Suspense>
    </main>
  );
}
