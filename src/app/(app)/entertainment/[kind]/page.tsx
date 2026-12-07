import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LessonCard } from "@/components/catalog/LessonCard";
import { LevelChips } from "@/components/catalog/LevelChips";
import { getCurrentUser } from "@/lib/auth";
import { listEntertainment, type EntertainmentKind } from "@/lib/catalog";
import { isLevel } from "@/lib/taxonomy";
import { BackLink } from "@/components/ui/BackLink";

const KINDS: Record<EntertainmentKind, { title: string; empty: string }> = {
  movies: { title: "Xem phim", empty: "Chưa có phim ở cấp độ này." },
  stories: { title: "Đọc truyện", empty: "Chưa có truyện ở cấp độ này." },
};

// The slug is checked before streaming so an unknown one returns a real 404.
export const instant = false;

export function generateStaticParams() {
  return Object.keys(KINDS).map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: PageProps<"/entertainment/[kind]">) {
  const { kind } = await params;
  return { title: KINDS[kind as EntertainmentKind]?.title ?? "Giải trí" };
}

async function Grid({ kind, searchParams }: { kind: EntertainmentKind; searchParams: PageProps<"/entertainment/[kind]">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/entertainment/${kind}`);
  const { level: raw } = await searchParams;
  const level = isLevel(raw) ? raw : undefined;
  const items = await listEntertainment(user.id, kind, level);

  return (
    <>
      <LevelChips basePath={`/entertainment/${kind}`} current={level} />
      {items.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">{KINDS[kind].empty}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((l) => (
            <li key={l.id}>
              <LessonCard lesson={l} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default async function EntertainmentKindPage({ params, searchParams }: PageProps<"/entertainment/[kind]">) {
  const kind = (await params).kind as EntertainmentKind;
  // Only /entertainment/movies and /entertainment/stories exist (checked before streaming: real 404).
  if (!KINDS[kind]) notFound();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <BackLink href="/entertainment">Giải trí</BackLink>
      <h1 className="mt-2 mb-4 text-2xl font-semibold text-gray-900 sm:text-3xl">{KINDS[kind].title}</h1>
      <Suspense
        fallback={
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-gray-200" />
            ))}
          </div>
        }
      >
        <Grid kind={kind} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
