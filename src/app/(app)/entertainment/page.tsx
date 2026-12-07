import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LessonCard } from "@/components/catalog/LessonCard";
import { LevelChips } from "@/components/catalog/LevelChips";
import { ArrowRightIcon, BookOpenIcon, FilmIcon } from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth";
import { listEntertainment, type EntertainmentKind } from "@/lib/catalog";

export const metadata: Metadata = { title: "Giải trí" };

const SECTIONS: {
  kind: EntertainmentKind;
  title: string;
  blurb: string;
  accent: string;
}[] = [
  {
    kind: "movies",
    title: "Xem phim",
    blurb: "Video có phụ đề song ngữ, bấm vào từ để tra nghĩa.",
    accent: "bg-sky-50 text-sky-600 ring-sky-200/70",
  },
  {
    kind: "stories",
    title: "Đọc truyện",
    blurb: "Truyện ngắn song ngữ, chỉnh cỡ chữ và ẩn/hiện bản dịch.",
    accent: "bg-orange-50 text-orange-600 ring-orange-200/70",
  },
];
const PREVIEW = 6;

async function Section({ kind, title, blurb, accent }: (typeof SECTIONS)[number]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/entertainment");
  const items = await listEntertainment(user.id, kind, undefined, PREVIEW + 1);
  const Icon = kind === "movies" ? FilmIcon : BookOpenIcon;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accent}`}>
            <Icon size={18} />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-sm text-slate-500">{blurb}</p>
          </div>
        </div>
        <Link
          href={`/entertainment/${kind}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-sky-600 transition hover:bg-sky-50"
        >
          <span>Xem tất cả</span>
          <ArrowRightIcon size={15} />
        </Link>
      </div>
      <LevelChips basePath={`/entertainment/${kind}`} />
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-900/8">
          Chưa có nội dung.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {items.slice(0, PREVIEW).map((l) => (
            <li key={l.id}>
              <LessonCard lesson={l} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SectionSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-10 w-52 animate-pulse rounded-xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}

export default function EntertainmentPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8 sm:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Giải trí</h1>
        <p className="mt-1 text-sm text-slate-600">Học tiếng Anh qua phim và truyện, chọn theo cấp độ của bạn.</p>
      </div>
      {SECTIONS.map((s) => (
        <Suspense key={s.kind} fallback={<SectionSkeleton />}>
          <Section {...s} />
        </Suspense>
      ))}
    </main>
  );
}
