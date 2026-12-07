import type { DayActivity } from "@/lib/dashboard";

// Sequential blue ramp (steps 200/350/500/650); empty days use the neutral gray.
const EMPTY = "#ecebe8";
const STEPS = ["#9ec5f4", "#5598e7", "#256abf", "#104281"];

/** Whether the day kept the streak: the same counters that update it (heartbeat minutes alone do not). */
function isActive(d: DayActivity) {
  return d.watchMin + d.readMin + d.reviewCount + d.examCount + d.speakingCount + d.writingCount + d.lessons > 0;
}

/** Intensity of an active day: minutes plus one per review, five per exam/speaking/writing/lesson. */
function score(d: DayActivity) {
  if (!isActive(d)) return 0;
  const minutes = Math.max(d.watchMin + d.readMin, d.studyMin);
  return Math.max(1, minutes + d.reviewCount + 5 * (d.examCount + d.speakingCount + d.writingCount + d.lessons));
}

function level(s: number) {
  if (s <= 0) return -1;
  if (s < 5) return 0;
  if (s < 15) return 1;
  if (s < 30) return 2;
  return 3;
}

const label = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;

function describe(d: DayActivity) {
  const parts = [
    d.watchMin && `${d.watchMin} phút xem`,
    d.readMin && `${d.readMin} phút đọc`,
    d.reviewCount && `${d.reviewCount} thẻ ôn`,
    d.examCount && `${d.examCount} bài thi`,
    d.speakingCount && `${d.speakingCount} bài nói`,
    d.writingCount && `${d.writingCount} bài viết`,
    d.lessons && `${d.lessons} bài học`,
    d.studyMin && `${d.studyMin} phút học`,
  ].filter(Boolean);
  if (!isActive(d)) return `${label(d.date)}: ${parts.length ? `chưa tính vào chuỗi (${parts.join(", ")})` : "không hoạt động"}`;
  return `${label(d.date)}: ${parts.join(", ")}`;
}

export function StreakCalendar({ activity30, streak }: { activity30: DayActivity[]; streak: number }) {
  const activeDays = activity30.filter(isActive).length;

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold text-gray-900">Lịch học 30 ngày</h2>
        <p className="text-sm text-gray-500">
          {activeDays}/30 ngày có học · chuỗi {streak} ngày
        </p>
      </div>
      <ol className="mt-4 grid grid-cols-10 gap-1.5 sm:gap-2" aria-label="Hoạt động 30 ngày gần nhất">
        {activity30.map((d, i) => {
          const lv = level(score(d));
          const isToday = i === activity30.length - 1;
          return (
            <li
              key={d.date}
              title={describe(d)}
              aria-label={describe(d)}
              className={`aspect-square rounded-md ${isToday ? "ring-2 ring-gray-900 ring-offset-1" : ""}`}
              style={{ background: lv < 0 ? EMPTY : STEPS[lv] }}
            />
          );
        })}
      </ol>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-gray-500">
        <span>Ít</span>
        {[EMPTY, ...STEPS].map((c) => (
          <span key={c} className="h-3 w-3 rounded-sm" style={{ background: c }} />
        ))}
        <span>Nhiều</span>
      </div>
    </section>
  );
}
