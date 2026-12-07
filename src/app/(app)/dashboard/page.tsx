import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MasteryChart } from "@/components/dashboard/MasteryChart";
import { MinutesChart } from "@/components/dashboard/MinutesChart";
import { StreakCalendar } from "@/components/dashboard/StreakCalendar";
import { TodayGoals } from "@/components/goals/TodayGoals";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats, type DashboardStats } from "@/lib/dashboard";
import { getTodayGoals, type GoalDayView } from "@/lib/goal-store";
import { getReviewStats, type ReviewStats } from "@/lib/review";
import { ReviewStatsCard } from "@/components/flashcards/ReviewStatsCard";

export const metadata: Metadata = { title: "Bảng điều khiển" };

function StatTile({
  label,
  value,
  sub,
  accent = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "orange" | "sky" | "indigo" | "default";
}) {
  const styles = {
    orange: "bg-gradient-to-br from-white via-white to-orange-50/50 text-orange-600 ring-orange-200/80",
    sky: "bg-gradient-to-br from-white via-white to-sky-50/50 text-sky-700 ring-sky-200/80",
    indigo: "bg-gradient-to-br from-white via-white to-indigo-50/30 text-indigo-700 ring-indigo-200/60",
    default: "bg-white text-slate-900 ring-slate-200/90",
  }[accent];

  return (
    <div className={`rounded-2xl p-4 shadow-xs ring-1 transition-all duration-200 hover:shadow-sm ${styles}`}>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black tabular-nums sm:text-3xl">{value}</p>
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
    <section className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/90 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">⚡ Từ cần ôn hôm nay</h2>
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 ring-1 ring-sky-200/80">
          {due.total} từ
        </span>
      </div>
      {due.total === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Không có từ nào đến hạn. Tuyệt vời!</p>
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
              <li className="px-1.5 py-1.5 text-xs font-semibold text-slate-400">
                +{due.total - due.words.length} từ khác
              </li>
            )}
          </ul>
          <ul className="mt-4 divide-y divide-slate-100">
            {due.decks.map((d) => (
              <li key={d.deckId} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="min-w-0 truncate text-sm font-semibold text-slate-700">
                  {d.name} <span className="text-xs font-normal text-slate-400">({d.count})</span>
                </span>
                <Link
                  href={`/flashcards/${d.deckId}/review`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:from-orange-500 hover:to-amber-500 hover:shadow-md hover:shadow-orange-500/30 active:translate-y-0"
                >
                  Ôn ngay ➔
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
        <div role="status" className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          Tạo tài khoản thành công!
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 p-6 text-white shadow-md ring-1 ring-white/10 sm:p-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Xin chào, {user.fullName}! 👋</h1>
            <p className="mt-1 text-sm text-slate-300">
              Chào mừng bạn quay trở lại. Hãy tiếp tục học tập và duy trì chuỗi thành tích hôm nay nhé!
            </p>
          </div>
          <Link
            href="/flashcards"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-amber-600 hover:to-orange-600 hover:shadow-lg hover:shadow-orange-500/40 active:translate-y-0"
          >
            Tiếp tục học ngay ➔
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
              label="Chuỗi ngày học"
              value={`${stats.streak} 🔥`}
              sub={stats.streak ? "ngày liên tiếp" : "Học hôm nay để bắt đầu chuỗi"}
            />
            <StatTile
              accent="sky"
              label="Từ đã học"
              value={String(stats.totalCards)}
              sub={`${stats.mastery.MASTERED} từ đã thuộc`}
            />
            <StatTile
              accent="indigo"
              label="Giờ học (30 ngày)"
              value={formatHours(stats.minutes.last30.watch + stats.minutes.last30.read)}
              sub={`7 ngày: ${formatHours(stats.minutes.last7.watch + stats.minutes.last7.read)}`}
            />
            <StatTile
              accent="default"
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
      <div className="h-8 w-56 animate-pulse rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-200" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="h-72 animate-pulse rounded-2xl bg-gray-200 lg:col-span-3" />
        <div className="h-72 animate-pulse rounded-2xl bg-gray-200 lg:col-span-2" />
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
