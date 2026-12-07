import type { ReviewStats } from "@/lib/review";

const DAY = new Intl.DateTimeFormat("vi-VN", { weekday: "short", timeZone: "UTC" });

/** New / learning / due counts, a 7-day due forecast and 30-day retention. */
export function ReviewStatsCard({ stats, title = "Thống kê ôn tập" }: { stats: ReviewStats; title?: string }) {
  const max = Math.max(1, ...stats.forecast.map((f) => f.count));
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <h2 className="font-semibold text-gray-900">{title}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-blue-50 p-3">
          <dt className="text-xs text-blue-800">Thẻ mới</dt>
          <dd className="text-2xl font-bold tabular-nums text-blue-900">{stats.newCount}</dd>
        </div>
        <div className="rounded-xl bg-orange-50 p-3">
          <dt className="text-xs text-orange-800">Đang học</dt>
          <dd className="text-2xl font-bold tabular-nums text-orange-900">{stats.learningCount}</dd>
        </div>
        <div className="rounded-xl bg-red-50 p-3">
          <dt className="text-xs text-red-800">Đến hạn hôm nay</dt>
          <dd className="text-2xl font-bold tabular-nums text-red-900">{stats.dueToday}</dd>
        </div>
        <div className="rounded-xl bg-green-50 p-3">
          <dt className="text-xs text-green-800">Tỉ lệ nhớ 30 ngày</dt>
          <dd className="text-2xl font-bold tabular-nums text-green-900">{stats.retention30 === null ? "–" : `${stats.retention30}%`}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs font-medium text-gray-500">Dự báo số thẻ đến hạn 7 ngày tới</p>
      <ol className="mt-2 grid grid-cols-7 items-end gap-1.5" aria-label="Dự báo thẻ đến hạn">
        {stats.forecast.map((f) => (
          <li key={f.date} className="flex flex-col items-center gap-1">
            <span className="text-xs tabular-nums text-gray-600">{f.count}</span>
            <span className="flex h-16 w-full items-end rounded bg-gray-50" aria-hidden>
              <span className="block w-full rounded bg-blue-400" style={{ height: `${(f.count / max) * 100}%` }} />
            </span>
            <span className="text-[11px] text-gray-500">{DAY.format(new Date(`${f.date}T00:00:00Z`))}</span>
          </li>
        ))}
      </ol>
      {stats.retention30 !== null && (
        <p className="mt-3 text-xs text-gray-500">Tỉ lệ nhớ tính trên {stats.reviews30} lượt ôn thẻ đã thuộc (không bấm “Học lại”).</p>
      )}
    </section>
  );
}
