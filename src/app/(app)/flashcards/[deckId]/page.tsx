import { notFound, redirect } from "next/navigation";
import { AddTermsPanel } from "@/components/flashcards/AddTermsPanel";
import { CardList } from "@/components/flashcards/CardList";
import { DeckHeader } from "@/components/flashcards/DeckHeader";
import { ReviewStatsCard } from "@/components/flashcards/ReviewStatsCard";
import { getCurrentUser } from "@/lib/auth";
import { endOfTodayVN, getDeck, listCards, listDecks } from "@/lib/flashcards";
import { getReviewStats } from "@/lib/review";

// Resolve the deck before streaming starts so an unknown id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/flashcards/[deckId]">) {
  const user = await getCurrentUser();
  const deck = user ? await getDeck(user.id, (await params).deckId) : null;
  return { title: deck?.name ?? "Flashcard" };
}

const DUE_DATE = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
});

export default async function DeckPage({ params }: PageProps<"/flashcards/[deckId]">) {
  const { deckId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/flashcards/${encodeURIComponent(deckId)}`);

  // Only the owner's deck is found; anything else is a 404.
  const deck = await getDeck(user.id, deckId);
  if (!deck) notFound();

  const [cards, decks, stats] = await Promise.all([listCards(user.id, deck.id), listDecks(user.id), getReviewStats(user.id, deck.id)]);
  const endOfToday = endOfTodayVN();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <DeckHeader id={deck.id} name={deck.name} cardCount={deck.cardCount} />
      <div className="mt-6">
        <ReviewStatsCard stats={stats} />
      </div>
      <div className="mt-6">
        <AddTermsPanel deckId={deck.id} existingTerms={cards.map((c) => c.headword)} missingCount={cards.filter((c) => !c.meaningVi).length} />
      </div>
      <div className="mt-6">
        <CardList
          cards={cards.map((c) => {
            const due = new Date(c.due);
            const isDue = due <= endOfToday;
            return { ...c, isDue, dueText: isDue ? "Cần ôn hôm nay" : `Ôn ngày ${DUE_DATE.format(due)}` };
          })}
          otherDecks={decks.filter((d) => d.id !== deck.id).map((d) => ({ id: d.id, name: d.name }))}
        />
      </div>
    </main>
  );
}
