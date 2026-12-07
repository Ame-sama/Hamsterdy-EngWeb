import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MasteryChart } from "@/components/dashboard/MasteryChart";
import { MinutesChart } from "@/components/dashboard/MinutesChart";
import { StreakCalendar } from "@/components/dashboard/StreakCalendar";
import { ReviewStatsCard } from "@/components/flashcards/ReviewStatsCard";
import { TodayGoals } from "@/components/goals/TodayGoals";
import {
  ArrowRightIcon,
  AwardIcon,
  CheckCircleIcon,
  ClockIcon,
  FlameIcon,
  LayersIcon,
  SparklesIcon,
  ZapIcon,
} from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats, type DashboardStats } from "@/lib/dashboard";
import { getTodayGoals, type GoalDayView } from "@/lib/goal-store";
import { getReviewStats, type ReviewStats } from "@/lib/review";

export const metadata: Metadata = { title: "Bảng điều khiển" };

function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  accent = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  accent?: "orange" | "sky" | "indigo" | "default";
}) {
  const iconStyle = {
    orange: "bg-orange-50 text-orange-600 ring-orange-200/70",
    sky: "bg-sky-50 text-sky-600 ring-sky-200/70",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
    default: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
  }[accent];

  return (
    <div className="ease-pro rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${iconStyle}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">{value}</p>
      {sub && <p className="mt-1 text-xs font-medium text-slate-500">{sub}</p>}
    </div>
  );
}

function formatHours(minutes: number) {
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} giờ ${m}p` : `${h} giờ`;
}

function DueToday({ due }: { due: DashboardStats["dueToday"] }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-2xs ring-1 ring-slate-900/8 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
          <ZapIcon size={17} className="text-orange-500" />
          <span>Từ cần ôn hôm nay</span>
        </h2>
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-bold text-sky-700 ring-1 ring-sky-200/80">
          {due.total} từ
        </span>
      </div>
      {due.total === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Không có từ nào đến hạn. Bạn đã hoàn thành xuất sắc!</p>
      ) : (
        <>
          <ul className="mt-3.5 flex flex-wrap gap-2">
            {due.words.map((w) => (
              <li
                key={`${w.deckId}-${w.headword}`}
                className="rounded-xl bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 ring-1 ring-slate-200/80"
              >
                <span className="font-bold text-slate-900">{w.headword}</span>
                {w.meaningVi && <span className="text-slate-500"> · {w.meaningVi}</span>}
              </li>
            ))}
            {due.total > due.words.length && (
              <li className="px-1.5 py-1.5 text-xs font-semibold text-slate-500">
                +{due.total - due.words.length} từ khác
              </li>
            )}
          </ul>
          <ul className="mt-4 divide-y divide-slate-100">
            {due.decks.map((d) => (
              <li key={d.deckId} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="min-w-0 truncate text-sm font-semibold text-slate-700">
                  {d.name} <span className="font-mono text-xs font-normal text-slate-500">({d.count})</span>
                </span>
                <Link
                  href={`/flashcards/${d.deckId}/review`}
                  className="ease-pro inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition duration-150 hover:bg-sky-700"
                >
                  <span>Ôn ngay</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const { welcome } = await searchParams;

  let stats: DashboardStats | null = null;
  let goals: GoalDayView | null = null;
  let reviewStats: ReviewStats | null = null;
  try {
    [stats, goals, reviewStats] = await Promise.all([getDashboardStats(user.id), getTodayGoals(user.id), getReviewStats(user.id)]);
  } catch (err) {
    console.error("dashboard stats failed", err);
  }

  return (
    <>
      {welcome === "1" && (
        <div role="status" className="mb-6 flex items-center gap-2.5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircleIcon size={18} className="text-emerald-600" />
          <span>Tạo tài khoản thành công!</span>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-md ring-1 ring-white/10 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <SparklesIcon size={14} />
              <span>Không gian học tập</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Xin chào, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Chào mừng bạn quay trở lại. Hãy tiếp tục học tập và duy trì chuỗi thành tích hôm nay.
            </p>
          </div>
          <Link
            href="/flashcards"
            className="ease-pro inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-150 hover:bg-sky-400"
          >
            <span>Tiếp tục học ngay</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      </div>

      {!stats ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          Không tải được số liệu học tập. Vui lòng tải lại trang.
        </p>
      ) : (
        <div className="space-y-6">
          {goals && <TodayGoals day={goals} />}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatTile
              accent="orange"
              icon={FlameIcon}
              label="Chuỗi ngày học"
              value={`${stats.streak} ngày`}
              sub={stats.streak ? "duy trì liên tiếp" : "Học hôm nay để bắt đầu chuỗi"}
            />
            <StatTile
              accent="sky"
              icon={LayersIcon}
              label="Từ đã học"
              value={String(stats.totalCards)}
              sub={`${stats.mastery.MASTERED} từ đã thuộc`}
            />
            <StatTile
              accent="indigo"
              icon={ClockIcon}
              label="Giờ học (30 ngày)"
              value={formatHours(stats.minutes.last30.watch + stats.minutes.last30.read)}
              sub={`7 ngày: ${formatHours(stats.minutes.last7.watch + stats.minutes.last7.read)}`}
            />
            <StatTile
              accent="default"
              icon={AwardIcon}
              label="Bài thi hoàn thành"
              value={String(stats.examsCompleted)}
              sub="kết quả đã lưu"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <MinutesChart activity30={stats.activity30} />
            </div>
            <div className="lg:col-span-2">
              <MasteryChart mastery={stats.mastery} decks={stats.decks} />
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <StreakCalendar activity30={stats.activity30} streak={stats.streak} />
            <DueToday due={stats.dueToday} />
          </div>
          {reviewStats && <ReviewStatsCard stats={reviewStats} title="Flashcard: thống kê ôn tập" />}
        </div>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200 lg:col-span-2" />
      </div>
    </div>
  );
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
