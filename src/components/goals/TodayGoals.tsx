import Link from "next/link";
import type { GoalDayView } from "@/lib/goal-store";
import { formatTarget, GOAL_KIND_LABEL } from "@/lib/goals";

/** Dashboard card: today's goals with progress. */
export function TodayGoals({ day }: { day: GoalDayView }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/90 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">🎯 Mục tiêu hôm nay</h2>
        {day.percent !== null && (
          <span className="rounded-xl bg-sky-50 px-2.5 py-0.5 text-xl font-black tabular-nums text-sky-700 ring-1 ring-sky-200/80">
            {day.percent}%
          </span>
        )}
      </div>
      {day.off ? (
        <p className="mt-3 text-sm text-slate-500">Hôm nay là ngày nghỉ 🌿</p>
      ) : day.items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Bạn chưa đặt mục tiêu cho hôm nay.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {day.items.map((it) => (
            <li key={`${it.kind}-${it.unit}`} className="rounded-xl bg-slate-50/70 p-3 ring-1 ring-slate-200/60">
              <div className="flex justify-between gap-2 text-xs font-semibold">
                <span className="text-slate-700">{GOAL_KIND_LABEL[it.kind]}</span>
                <span className="tabular-nums text-slate-500">
                  {Math.min(it.done, it.target)}/{formatTarget(it)}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/70" aria-hidden>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    it.percent >= 100
                      ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                      : "bg-gradient-to-r from-sky-500 to-blue-600"
                  }`}
                  style={{ width: `${Math.min(it.percent, 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/goals"
        className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sky-600 transition-colors hover:text-sky-700 hover:underline"
      >
        {day.items.length || day.off ? "Xem và sửa mục tiêu →" : "Đặt mục tiêu ngay →"}
      </Link>
    </section>
  );
}
