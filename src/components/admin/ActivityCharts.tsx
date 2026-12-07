"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityPoint, Period } from "@/lib/admin-stats";

const FILL = "#38bdf8";

const PERIODS: { value: Period; label: string }[] = [
  { value: "day", label: "Ngày" },
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
];

const METRICS: { key: "logins" | "watchMin" | "exams"; title: string; unit: string }[] = [
  { key: "logins", title: "Lượt đăng nhập", unit: "lượt" },
  { key: "watchMin", title: "Phút xem video", unit: "phút" },
  { key: "exams", title: "Bài thi đã làm", unit: "bài" },
];

function label(key: string, period: Period) {
  if (period === "month") return `${key.slice(5, 7)}/${key.slice(0, 4)}`;
  return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
}

function tooltipTitle(key: string, period: Period) {
  if (period === "week") return `Tuần từ ${label(key, period)}`;
  if (period === "month") return `Tháng ${label(key, period)}`;
  return label(key, period);
}

export function ActivityCharts({ series }: { series: Record<Period, ActivityPoint[]> }) {
  const [period, setPeriod] = useState<Period>("day");
  const data = series[period];

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#22242A] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">Hoạt động học tập</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Thống kê {period === "day" ? "30 ngày" : period === "week" ? "12 tuần" : "12 tháng"} gần nhất
          </p>
        </div>
        <div role="group" aria-label="Gộp theo" className="inline-flex rounded-xl bg-[#1B1D21] p-1 ring-1 ring-white/[0.08]">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              aria-pressed={period === p.value}
              className={`ease-pro min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition duration-150 ${
                period === p.value ? "bg-sky-500 text-white shadow-xs" : "text-slate-400 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {METRICS.map((m) => {
          const total = data.reduce((s, d) => s + d[m.key], 0);
          return (
            <div key={m.key} className="rounded-xl border border-white/[0.06] bg-[#1B1D21]/60 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-200">{m.title}</h3>
                <p className="font-mono text-xs text-sky-400">
                  {total.toLocaleString("vi-VN")} {m.unit}
                </p>
              </div>
              <div className="mt-3 h-48">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 192 }}>
                  <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }} barCategoryGap="22%">
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.07)" />
                    <XAxis
                      dataKey="key"
                      tickFormatter={(k: string) => label(k, period)}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                      interval={period === "day" ? 6 : 2}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                      labelFormatter={(k) => tooltipTitle(String(k), period)}
                      formatter={(v) => [`${Number(v).toLocaleString("vi-VN")} ${m.unit}`, m.title]}
                      contentStyle={{
                        backgroundColor: "#2A2D35",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: 10,
                        fontSize: 12,
                        color: "#f8fafc",
                      }}
                      itemStyle={{ color: "#38bdf8" }}
                      labelStyle={{ color: "#cbd5e1", marginBottom: 4 }}
                    />
                    <Bar dataKey={m.key} fill={FILL} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
