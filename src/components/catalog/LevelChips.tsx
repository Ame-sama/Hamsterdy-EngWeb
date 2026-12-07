import Link from "next/link";
import { LEVELS, type Level } from "@/lib/taxonomy";

const chip = (active: boolean) =>
  `inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition ${
    active ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-gray-700 ring-gray-300 hover:bg-gray-50"
  }`;

/** Level filter as links (?level=A1…C2; no level = all levels). Each link carries data-level. */
export function LevelChips({
  basePath,
  current,
  counts,
}: {
  basePath: string;
  current?: Level;
  /** Optional done/total per level, shown as a small counter. */
  counts?: Partial<Record<Level | "ALL", { done: number; total: number }>>;
}) {
  const count = (key: Level | "ALL") => {
    const c = counts?.[key];
    return c && c.total ? <span className="text-xs opacity-75">{c.done}/{c.total}</span> : null;
  };
  return (
    <nav aria-label="Lọc theo cấp độ" className="flex flex-wrap gap-2">
      <Link href={basePath} data-level="ALL" className={chip(!current)} aria-current={!current ? "page" : undefined}>
        Tất cả {count("ALL")}
      </Link>
      {LEVELS.map((l) => (
        <Link
          key={l}
          href={`${basePath}?level=${l}`}
          data-level={l}
          className={chip(current === l)}
          aria-current={current === l ? "page" : undefined}
        >
          {l} {count(l)}
        </Link>
      ))}
    </nav>
  );
}
