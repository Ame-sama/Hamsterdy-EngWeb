"use client";

import { useCallback, useState } from "react";
import { GoalItemsEditor } from "@/components/goals/GoalItemsEditor";
import type { GoalDayView, GoalWeekView } from "@/lib/goal-store";
import {
  addDays,
  formatTarget,
  GOAL_KIND_LABEL,
  GOAL_PRESETS,
  mondayOf,
  WEEKDAY_LABEL,
  WEEKDAYS,
  type GoalItem,
  type WeekDays,
  type Weekday,
} from "@/lib/goals";
import { dayInputSchema, planInputSchema } from "@/lib/validation/goals";

const btn = "rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50";
const primary = `${btn} bg-blue-600 text-white hover:bg-blue-700`;
const ghost = `${btn} text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50`;

const plain = (items: GoalItem[]): GoalItem[] => items.map(({ kind, unit, target }) => ({ kind, unit, target }));
const dm = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Lưu thất bại. Vui lòng thử lại.");
  return data;
}

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-gray-100" aria-hidden>
      <div className={`h-full rounded-full ${percent >= 100 ? "bg-green-500" : "bg-blue-500"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

function DayCard({ day, onEdit }: { day: GoalDayView; onEdit: () => void }) {
  return (
    <li
      className={`flex flex-col rounded-2xl bg-white p-4 ring-1 ${day.isToday ? "ring-2 ring-blue-500" : "ring-gray-200"} ${
        day.editable ? "" : "opacity-80"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900">
            {WEEKDAY_LABEL[day.weekday]} <span className="font-normal text-gray-500">{dm(day.date)}</span>
          </p>
          <div className="mt-1 flex flex-wrap gap-1 text-xs">
            {day.isToday && <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">Hôm nay</span>}
            {day.source === "OVERRIDE" && day.editable && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">Đã sửa riêng</span>}
          </div>
        </div>
        {day.percent !== null && <span className="text-lg font-bold tabular-nums text-gray-900">{day.percent}%</span>}
      </div>

      {day.off ? (
        <p className="mt-3 text-sm text-gray-500">Ngày nghỉ 🌿</p>
      ) : day.items.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">Chưa đặt mục tiêu.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {day.items.map((it) => (
            <li key={`${it.kind}-${it.unit}`} className="space-y-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className="text-gray-700">{GOAL_KIND_LABEL[it.kind]}</span>
                <span className="tabular-nums text-gray-500">
                  {Math.min(it.done, it.target)}/{formatTarget(it)}
                </span>
              </div>
              <Bar percent={it.percent} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-3">
        {day.editable ? (
          <button type="button" onClick={onEdit} className="text-sm font-medium text-blue-600 hover:underline">
            Sửa ngày này
          </button>
        ) : (
          <span className="text-xs text-gray-400">Đã qua, chỉ xem</span>
        )}
      </div>
    </li>
  );
}

function PresetButtons({ onPick }: { onPick: (days: WeekDays) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-gray-500">Mẫu nhanh:</span>
      {GOAL_PRESETS.map((p) => (
        <button key={p.id} type="button" onClick={() => onPick(p.days)} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200">
          {p.label}
        </button>
      ))}
    </div>
  );
}

function DayEditor({ day, onDone, onCancel }: { day: GoalDayView; onDone: () => void; onCancel: () => void }) {
  const [items, setItems] = useState<GoalItem[]>(plain(day.items));
  const [off, setOff] = useState(day.off);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function save() {
    const parsed = dayInputSchema.safeParse({ items, off });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    void run(() => send(`/api/goals/day/${day.date}`, "PUT", parsed.data));
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-blue-200" aria-label="Sửa mục tiêu ngày">
      <h2 className="font-semibold text-gray-900">
        Sửa mục tiêu {WEEKDAY_LABEL[day.weekday]} {dm(day.date)}
      </h2>
      <p className="text-sm text-gray-500">Chỉ áp dụng cho ngày này; các tuần khác vẫn theo lịch mẫu.</p>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={off} onChange={(e) => setOff(e.target.checked)} className="h-4 w-4" />
        Ngày nghỉ (không đặt mục tiêu)
      </label>
      {!off && (
        <>
          <PresetButtons onPick={(days) => setItems(plain(days[day.weekday]))} />
          <GoalItemsEditor items={items} onChange={setItems} />
        </>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={busy} className={primary}>
          {busy ? "Đang lưu..." : "Áp dụng cho ngày này"}
        </button>
        {day.source === "OVERRIDE" && (
          <button type="button" disabled={busy} onClick={() => void run(() => send(`/api/goals/day/${day.date}`, "DELETE"))} className={ghost}>
            Khôi phục theo lịch mẫu
          </button>
        )}
        <button type="button" onClick={onCancel} disabled={busy} className={ghost}>
          Hủy
        </button>
      </div>
    </section>
  );
}

function PlanEditor({ initial, today, onDone, onCancel }: { initial: WeekDays; today: string; onDone: () => void; onCancel: () => void }) {
  const thisWeek = mondayOf(today);
  const nextWeek = addDays(thisWeek, 7);
  const [days, setDays] = useState<WeekDays>(() => Object.fromEntries(WEEKDAYS.map((d) => [d, plain(initial[d])])) as WeekDays);
  const [active, setActive] = useState<Weekday>("mon");
  const [from, setFrom] = useState(nextWeek);
  const [clearOverrides, setClearOverrides] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const copyToAll = () => setDays(Object.fromEntries(WEEKDAYS.map((d) => [d, plain(days[active])])) as WeekDays);

  async function save() {
    const parsed = planInputSchema.safeParse({ effectiveFrom: from, days, clearOverridesFrom: clearOverrides });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const day = issue.path[1] as Weekday | undefined;
      setError(day && WEEKDAY_LABEL[day] ? `${WEEKDAY_LABEL[day]}: ${issue.message}` : issue.message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await send("/api/goals/plan", "PUT", parsed.data);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-blue-200" aria-label="Sửa lịch mẫu hằng tuần">
      <h2 className="font-semibold text-gray-900">Lịch mẫu hằng tuần</h2>
      <p className="text-sm text-gray-500">Lịch này lặp lại mỗi tuần. Ngày đã sửa riêng vẫn giữ nguyên trừ khi bạn chọn xóa.</p>
      <PresetButtons onPick={(d) => setDays(Object.fromEntries(WEEKDAYS.map((k) => [k, plain(d[k])])) as WeekDays)} />

      <div role="tablist" aria-label="Ngày trong tuần" className="flex gap-1 overflow-x-auto pb-1">
        {WEEKDAYS.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={active === d}
            onClick={() => setActive(d)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${active === d ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            {WEEKDAY_LABEL[d]}
            {days[d].length > 0 && <span className="ml-1 text-xs opacity-70">({days[d].length})</span>}
          </button>
        ))}
      </div>
      <GoalItemsEditor items={days[active]} onChange={(items) => setDays((s) => ({ ...s, [active]: items }))} />
      <button type="button" onClick={copyToAll} className="text-sm font-medium text-blue-600 hover:underline">
        Sao chép {WEEKDAY_LABEL[active]} sang các ngày khác
      </button>

      <fieldset className="space-y-2 rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
        <legend className="px-1 font-medium text-gray-900">Áp dụng từ</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="from" checked={from === thisWeek} onChange={() => setFrom(thisWeek)} />
          Tuần này (từ {dm(thisWeek)}; các ngày đã qua giữ mục tiêu cũ)
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="from" checked={from === nextWeek} onChange={() => setFrom(nextWeek)} />
          Tuần sau (từ {dm(nextWeek)})
        </label>
        <label className="flex items-center gap-2 pt-1">
          <input type="checkbox" checked={clearOverrides} onChange={(e) => setClearOverrides(e.target.checked)} />
          Xóa các ngày đã sửa riêng từ thời điểm áp dụng
        </label>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void save()} disabled={busy} className={primary}>
          {busy ? "Đang lưu..." : "Lưu lịch mẫu"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className={ghost}>
          Hủy
        </button>
      </div>
    </section>
  );
}

export function GoalsBoard({ initial }: { initial: GoalWeekView }) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ type: "day"; date: string } | { type: "plan" } | null>(null);

  const load = useCallback(async (week: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/goals?week=${week}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Không tải được mục tiêu.");
      setData(body);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const go = (week: string) => {
    setEditing(null);
    void load(week);
  };
  const done = () => {
    setEditing(null);
    void load(data.week);
  };
  const thisWeek = mondayOf(data.today);
  const editingDay = editing?.type === "day" ? data.days.find((d) => d.date === editing.date) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Chọn tuần" className="flex items-center gap-1">
          <button type="button" onClick={() => go(addDays(data.week, -7))} disabled={loading} className={ghost} aria-label="Tuần trước">
            ‹
          </button>
          <button type="button" onClick={() => go(thisWeek)} disabled={loading || data.week === thisWeek} className={ghost}>
            Tuần này
          </button>
          <button type="button" onClick={() => go(addDays(data.week, 7))} disabled={loading} className={ghost} aria-label="Tuần sau">
            ›
          </button>
          <span className="ml-2 text-sm text-gray-600">
            {dm(data.week)} – {dm(addDays(data.week, 6))}
          </span>
        </nav>
        <button type="button" onClick={() => setEditing({ type: "plan" })} className={primary}>
          Sửa lịch mẫu hằng tuần
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {editing?.type === "plan" && <PlanEditor key={data.week} initial={data.plan} today={data.today} onDone={done} onCancel={() => setEditing(null)} />}
      {editingDay && <DayEditor key={editingDay.date} day={editingDay} onDone={done} onCancel={() => setEditing(null)} />}

      {!data.planFrom && data.days.every((d) => d.source === "NONE") && !editing && (
        <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
          Bạn chưa có lịch mục tiêu. Bấm “Sửa lịch mẫu hằng tuần” và chọn một mẫu nhanh để bắt đầu.
        </p>
      )}

      <ul className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${loading ? "animate-pulse" : ""}`} aria-busy={loading}>
        {data.days.map((d) => (
          <DayCard key={d.date} day={d} onEdit={() => setEditing({ type: "day", date: d.date })} />
        ))}
      </ul>
    </div>
  );
}
