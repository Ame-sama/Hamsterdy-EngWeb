"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { DashboardStats } from "@/lib/dashboard";

// Ordinal blue ramp (validated): new -> learning -> mastered, light to dark.
const LEVELS = [
  { key: "NEW", label: "Mới", color: "#86b6ef" },
  { key: "LEARNING", label: "Đang học", color: "#3987e5" },
  { key: "MASTERED", label: "Đã thuộc", color: "#184f95" },
] as const;

export function MasteryChart({ mastery, decks }: Pick<DashboardStats, "mastery" | "decks">) {
  const total = mastery.NEW + mastery.LEARNING + mastery.MASTERED;
  const data = LEVELS.map((l) => ({ ...l, value: mastery[l.key] }));
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <h2 className="font-semibold text-gray-900">Mức độ thông thạo</h2>
      {total === 0 ? (
        <p className="mt-6 text-center text-sm text-gray-500">Chưa có từ nào trong flashcard.</p>
      ) : (
        <>
          <div className="mt-2 flex items-center gap-4">
            <div className="relative h-40 w-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 160, height: 160 }}>
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="label"
                    innerRadius="62%"
                    outerRadius="100%"
                    stroke="#fff"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {data.map((d) => (
                      <Cell key={d.key} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} từ`, ""]}
                    contentStyle={{ borderRadius: 8, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">{total}</span>
                <span className="text-xs text-gray-500">từ</span>
              </div>
            </div>
            {/* Legend with direct values (identity is never color-only). */}
            <ul className="space-y-2 text-sm">
              {data.map((d) => (
                <li key={d.key} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: d.color }} />
                  <span className="text-gray-700">{d.label}</span>
                  <span className="font-medium text-gray-900">{d.value}</span>
                  <span className="text-gray-500">({pct(d.value)}%)</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Table view: cards by status per deck. */}
          <table className="mt-4 w-full text-left text-sm">
            <caption className="sr-only">Số thẻ theo trạng thái của từng deck</caption>
            <thead className="text-xs text-gray-500">
              <tr>
                <th className="py-1 font-medium">Deck</th>
                {LEVELS.map((l) => (
                  <th key={l.key} className="py-1 text-right font-medium">
                    {l.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {decks.map((d) => (
                <tr key={d.deckId}>
                  <td className="max-w-[10rem] truncate py-1.5 text-gray-800">{d.name}</td>
                  {LEVELS.map((l) => (
                    <td key={l.key} className="py-1.5 text-right tabular-nums text-gray-700">
                      {d[l.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
