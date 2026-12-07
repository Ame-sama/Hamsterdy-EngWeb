"use client";

import {
  allowedUnits,
  GOAL_KIND_LABEL,
  GOAL_KINDS,
  ITEM_NOUN,
  MAX_GOAL_ITEMS,
  MAX_GOAL_TARGET,
  type GoalItem,
  type GoalKind,
  type GoalUnit,
} from "@/lib/goals";

const input =
  "rounded-lg border border-gray-300 bg-white px-2 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

/** Rows of (kind, target, unit) with add/remove. The parent validates on save. */
export function GoalItemsEditor({ items, onChange }: { items: GoalItem[]; onChange: (items: GoalItem[]) => void }) {
  const update = (i: number, patch: Partial<GoalItem>) => {
    const next = items.map((it, j) => (j === i ? { ...it, ...patch } : it));
    // Keep the unit valid for the chosen kind.
    if (patch.kind && !allowedUnits(patch.kind).includes(next[i].unit)) next[i] = { ...next[i], unit: "ITEMS" };
    onChange(next);
  };

  const add = () => {
    const used = new Set(items.map((i) => `${i.kind}:${i.unit}`));
    const kind = GOAL_KINDS.find((k) => !used.has(`${k}:ITEMS`)) ?? "REVIEW_CARDS";
    onChange([...items, { kind, unit: "ITEMS", target: kind === "REVIEW_CARDS" ? 20 : 1 }]);
  };

  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm text-gray-500">Chưa có mục tiêu nào.</p>}
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl bg-gray-50 p-2 sm:grid-cols-[1fr_88px_120px_auto]">
          <select
            aria-label="Loại mục tiêu"
            value={it.kind}
            onChange={(e) => update(i, { kind: e.target.value as GoalKind })}
            className={`${input} col-span-2 sm:col-span-1`}
          >
            {GOAL_KINDS.map((k) => (
              <option key={k} value={k}>
                {GOAL_KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <input
            aria-label="Số lượng"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_GOAL_TARGET}
            value={Number.isNaN(it.target) ? "" : it.target}
            onChange={(e) => update(i, { target: e.target.value === "" ? NaN : Number(e.target.value) })}
            className={input}
          />
          <select
            aria-label="Đơn vị"
            value={it.unit}
            onChange={(e) => update(i, { unit: e.target.value as GoalUnit })}
            className={input}
          >
            {allowedUnits(it.kind).map((u) => (
              <option key={u} value={u}>
                {u === "MINUTES" ? "phút" : ITEM_NOUN[it.kind]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            aria-label="Xóa mục tiêu"
            className="rounded-lg px-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Xóa
          </button>
        </div>
      ))}
      {items.length < MAX_GOAL_ITEMS && (
        <button type="button" onClick={add} className="text-sm font-medium text-blue-600 hover:underline">
          + Thêm mục tiêu
        </button>
      )}
    </div>
  );
}
