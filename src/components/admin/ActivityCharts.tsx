"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityPoint, Period } from "@/lib/admin-stats";

// Categorical slot 1 of the validated reference palette (light surface).
const FILL = "#2a78d6";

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
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-gray-900">Hoạt động học tập</h2>
          <p className="text-sm text-gray-500">
            {period === "day" ? "30 ngày" : period === "week" ? "12 tuần" : "12 tháng"} gần nhất
          </p>
        </div>
        <div role="group" aria-label="Gộp theo" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              aria-pressed={period === p.value}
              className={`px-3 py-1.5 text-sm ${period === p.value ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {METRICS.map((m) => {
          const total = data.reduce((s, d) => s + d[m.key], 0);
          return (
            <div key={m.key}>
              <h3 className="text-sm font-medium text-gray-900">{m.title}</h3>
              <p className="text-xs text-gray-500">
                Tổng: {total.toLocaleString("vi-VN")} {m.unit}
              </p>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 192 }}>
                  <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }} barCategoryGap="20%">
                    <CartesianGrid vertical={false} stroke="#ecebe8" />
                    <XAxis
                      dataKey="key"
                      tickFormatter={(k: string) => label(k, period)}
                      tick={{ fontSize: 11, fill: "#52514e" }}
                      tickLine={false}
                      axisLine={{ stroke: "#d6d5d0" }}
                      interval={period === "day" ? 6 : 2}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52514e" }} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(0,0,0,0.04)" }}
                      labelFormatter={(k) => tooltipTitle(String(k), period)}
                      formatter={(v) => [`${Number(v).toLocaleString("vi-VN")} ${m.unit}`, m.title]}
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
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
