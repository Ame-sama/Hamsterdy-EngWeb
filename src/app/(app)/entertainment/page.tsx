import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LessonCard } from "@/components/catalog/LessonCard";
import { LevelChips } from "@/components/catalog/LevelChips";
import { getCurrentUser } from "@/lib/auth";
import { listEntertainment, type EntertainmentKind } from "@/lib/catalog";

export const metadata: Metadata = { title: "Giải trí" };

const SECTIONS: { kind: EntertainmentKind; title: string; blurb: string }[] = [
  { kind: "movies", title: "Xem phim", blurb: "Video có phụ đề song ngữ, bấm vào từ để tra nghĩa." },
  { kind: "stories", title: "Đọc truyện", blurb: "Truyện ngắn song ngữ, chỉnh cỡ chữ và ẩn/hiện bản dịch." },
];
const PREVIEW = 6;

async function Section({ kind, title, blurb }: (typeof SECTIONS)[number]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/entertainment");
  const items = await listEntertainment(user.id, kind, undefined, PREVIEW + 1);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">{blurb}</p>
        </div>
        <Link href={`/entertainment/${kind}`} className="text-sm font-medium text-blue-600 hover:underline">
          Xem tất cả →
        </Link>
      </div>
      <LevelChips basePath={`/entertainment/${kind}`} />
      {items.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-500 ring-1 ring-gray-200">Chưa có nội dung.</p>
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
      <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-gray-200" />
        ))}
      </div>
    </div>
  );
}

export default function EntertainmentPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 sm:text-3xl">Giải trí</h1>
        <p className="mt-1 text-sm text-gray-600">Học tiếng Anh qua phim và truyện, chọn theo cấp độ của bạn.</p>
      </div>
      {SECTIONS.map((s) => (
        <Suspense key={s.kind} fallback={<SectionSkeleton />}>
          <Section {...s} />
        </Suspense>
      ))}
    </main>
  );
}
