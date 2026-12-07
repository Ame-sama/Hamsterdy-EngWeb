import Link from "next/link";
import type { SkillItem } from "@/lib/catalog";

const KIND: Record<SkillItem["kind"], { icon: string; label: string; done: string; style: string }> = {
  LESSON: { icon: "📘", label: "Bài học", done: "Đã học", style: "bg-blue-50" },
  EXAM: { icon: "📝", label: "Bài luyện", done: "Đã làm", style: "bg-violet-50" },
  LISTENING_QUIZ: { icon: "🎧", label: "Bài nghe + câu hỏi", done: "Đã làm", style: "bg-sky-50" },
  WRITING: { icon: "✍️", label: "Đề viết", done: "Đã nộp", style: "bg-emerald-50" },
  SPEAKING: { icon: "🎙️", label: "Chủ đề nói", done: "Đã nói", style: "bg-amber-50" },
};

export function SkillItemList({ items, empty }: { items: SkillItem[]; empty: string }) {
  if (!items.length) {
    return <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">{empty}</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const k = KIND[item.kind];
        return (
          <li key={`${item.kind}-${item.id}`}>
            <Link
              href={item.href}
              className="flex items-center gap-4 rounded-xl bg-white p-4 ring-1 ring-gray-200 transition hover:ring-blue-300"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${k.style}`} aria-hidden>
                {k.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                  <span>{k.label}</span>
                  <span className="rounded-full bg-gray-100 px-1.5 font-medium text-gray-700">{item.level ?? "Mọi cấp độ"}</span>
                </p>
                <p className="truncate font-medium text-gray-900">{item.title}</p>
                <p className="truncate text-sm text-gray-500">{item.meta}</p>
              </div>
              {item.done && (
                <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">{k.done}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
