import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SKILL_LABEL, TYPE_LABEL } from "@/components/exams/labels";
import { AwardIcon, ClipboardCheckIcon, LayersIcon } from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth";
import { listBundles, PART_LABEL } from "@/lib/bundles";
import { EXAM_SKILLS, EXAM_TYPES, listExams } from "@/lib/exams";
import type { ExamSkill, ExamType } from "@/lib/scoring";

export const metadata: Metadata = { title: "Luyện thi" };

type Search = PageProps<"/exams">["searchParams"];

function filterHref(type?: string, skill?: string) {
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (skill) p.set("skill", skill);
  const q = p.toString();
  return q ? `/exams?${q}` : "/exams";
}

const chip = (active: boolean) =>
  `ease-pro inline-flex min-h-[38px] items-center rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition duration-150 ${
    active ? "bg-sky-600 text-white ring-sky-600 shadow-2xs" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
  }`;

async function ExamList({ searchParams }: { searchParams: Search }) {
  if (!(await getCurrentUser())) redirect("/login?next=/exams");
  const sp = await searchParams;
  const type = EXAM_TYPES.find((t) => t === sp.type) as ExamType | undefined;
  const skill = EXAM_SKILLS.find((s) => s === sp.skill) as ExamSkill | undefined;
  const exams = await listExams({ type, skill });

  return (
    <>
      <div className="mb-6 space-y-3">
        <nav aria-label="Lọc theo dạng đề" className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-sm font-medium text-slate-500">Dạng đề</span>
          <Link href={filterHref(undefined, skill)} className={chip(!type)}>
            Tất cả
          </Link>
          {EXAM_TYPES.map((t) => (
            <Link key={t} href={filterHref(t, skill)} className={chip(type === t)}>
              {TYPE_LABEL[t]}
            </Link>
          ))}
        </nav>
        <nav aria-label="Lọc theo kỹ năng" className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-sm font-medium text-slate-500">Kỹ năng</span>
          <Link href={filterHref(type, undefined)} className={chip(!skill)}>
            Tất cả
          </Link>
          {EXAM_SKILLS.map((s) => (
            <Link key={s} href={filterHref(type, s)} className={chip(skill === s)}>
              {SKILL_LABEL[s]}
            </Link>
          ))}
          <Link href="/skills/writing" className={chip(false)}>
            Viết ↗
          </Link>
          <Link href="/skills/speaking" className={chip(false)}>
            Nói ↗
          </Link>
        </nav>
      </div>

      {exams.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-900/8">
          Không có đề thi phù hợp bộ lọc.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {exams.map((e) => (
            <li key={e.id}>
              <Link
                href={`/exams/${e.id}`}
                className="ease-pro flex h-full flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-2 text-xs font-semibold">
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-sky-700">{TYPE_LABEL[e.type]}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{SKILL_LABEL[e.skill]}</span>
                    </div>
                    <ClipboardCheckIcon size={16} className="text-slate-400" />
                  </div>
                  <h2 className="mt-3 font-display text-base font-bold text-slate-900">{e.title}</h2>
                </div>
                <p className="mt-2 font-mono text-xs text-slate-500">
                  {e.questionCount} câu · {e.durationMin} phút
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

async function BundleList() {
  if (!(await getCurrentUser())) redirect("/login?next=/exams?mode=full");
  const bundles = await listBundles();
  if (bundles.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-900/8">
        Chưa có bộ đề trọn bộ nào.
      </p>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {bundles.map((b) => (
        <li key={b.id}>
          <Link
            href={`/exams/bundles/${b.id}`}
            className="ease-pro flex h-full flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-sky-700">{b.type}</span>
                  {b.level && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{b.level}</span>}
                </div>
                <LayersIcon size={16} className="text-slate-400" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-slate-900">{b.title}</h2>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {b.parts.map((p) => PART_LABEL[p.skill]).join(" → ")} ·{" "}
              <span className="font-mono">{b.totalMin} phút</span>
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function ModeContent({ searchParams }: { searchParams: Search }) {
  const full = (await searchParams).mode === "full";
  return (
    <>
      <nav aria-label="Chế độ luyện thi" className="mb-6 inline-flex rounded-xl bg-slate-100 p-1">
        <Link href="/exams" aria-current={!full ? "page" : undefined} className={tab(!full)}>
          <ClipboardCheckIcon size={15} />
          <span>Từng kỹ năng</span>
        </Link>
        <Link href="/exams?mode=full" aria-current={full ? "page" : undefined} className={tab(full)}>
          <AwardIcon size={15} />
          <span>Trọn bộ 4 kỹ năng</span>
        </Link>
      </nav>
      {full ? <BundleList /> : <ExamList searchParams={searchParams} />}
    </>
  );
}

const tab = (active: boolean) =>
  `ease-pro inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition duration-150 ${
    active ? "bg-white text-sky-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
  }`;

export default function ExamsPage({ searchParams }: PageProps<"/exams">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Luyện thi</h1>
        <p className="mt-1 text-sm text-slate-600">Kiểm tra trình độ theo từng kỹ năng hoặc mô phỏng đề thi trọn bộ.</p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        }
      >
        <ModeContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
