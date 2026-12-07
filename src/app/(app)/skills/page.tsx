import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SkillLink } from "@/components/catalog/SkillLevelMemory";
import {
  BookOpenIcon,
  HeadphonesIcon,
  MicIcon,
  PenToolIcon,
  PuzzleIcon,
} from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth";
import { skillProgressByLevel } from "@/lib/catalog";
import { slugForSkill, type LessonSkill } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "Kỹ năng" };

const SKILLS: {
  skill: LessonSkill;
  title: string;
  accent: string;
  blurb: string;
}[] = [
  { skill: "LISTENING", title: "Nghe", accent: "bg-sky-50 text-sky-600 ring-sky-200/70", blurb: "Video hội thoại có phụ đề và bài luyện nghe." },
  { skill: "SPEAKING", title: "Nói", accent: "bg-orange-50 text-orange-600 ring-orange-200/70", blurb: "Ghi âm theo chủ đề, AI chấm phát âm và độ trôi chảy." },
  { skill: "READING", title: "Đọc", accent: "bg-emerald-50 text-emerald-600 ring-emerald-200/70", blurb: "Bài đọc theo cấp độ và đề đọc hiểu." },
  { skill: "WRITING", title: "Viết", accent: "bg-indigo-50 text-indigo-600 ring-indigo-200/70", blurb: "Viết email, mô tả, bài luận; AI chấm theo tiêu chí." },
];

const FOUNDATION = {
  skill: "GRAMMAR" as LessonSkill,
  title: "Ngữ pháp",
  accent: "bg-amber-50 text-amber-600 ring-amber-200/70",
  blurb: "Nền tảng cho cả 4 kỹ năng: bài lý thuyết và quiz.",
};

function SkillIcon({ skill }: { skill: LessonSkill }) {
  if (skill === "LISTENING") return <HeadphonesIcon size={20} />;
  if (skill === "SPEAKING") return <MicIcon size={20} />;
  if (skill === "READING") return <BookOpenIcon size={20} />;
  if (skill === "WRITING") return <PenToolIcon size={20} />;
  return <PuzzleIcon size={20} />;
}

async function SkillCard({ skill, title, accent, blurb }: (typeof SKILLS)[number]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/skills");
  const { ALL } = await skillProgressByLevel(user.id, skill);
  const pct = ALL.total ? Math.round((ALL.done / ALL.total) * 100) : 0;

  return (
    <SkillLink
      skill={skill}
      slug={slugForSkill(skill)}
      className="ease-pro flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-300"
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${accent}`}>
        <SkillIcon skill={skill} />
      </span>
      <h2 className="mt-4 font-display text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 flex-1 text-sm leading-6 text-slate-600">{blurb}</p>
      <div className="mt-4">
        <div className="flex justify-between text-xs font-medium text-slate-500">
          <span>Tiến độ</span>
          <span className="font-mono tabular-nums text-slate-700">
            {ALL.done}/{ALL.total}
          </span>
        </div>
        <div
          className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label={`Tiến độ ${title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="h-full rounded-full bg-sky-600 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </SkillLink>
  );
}

const cardSkeleton = <div className="h-48 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" />;

export default function SkillsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Kỹ năng</h1>
      <p className="mt-1 text-sm text-slate-600">Chọn kỹ năng, sau đó chọn cấp độ để bắt đầu học.</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SKILLS.map((s) => (
          <li key={s.skill}>
            <Suspense fallback={cardSkeleton}>
              <SkillCard {...s} />
            </Suspense>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Nền tảng</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Suspense fallback={cardSkeleton}>
          <SkillCard {...FOUNDATION} />
        </Suspense>
      </div>
    </main>
  );
}
