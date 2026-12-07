"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/users", label: "Tài khoản" },
  { href: "/admin/courses", label: "Khóa học & bài học" },
  { href: "/admin/exams", label: "Đề thi" },
  { href: "/admin/bundles", label: "Bộ đề 4 kỹ năng" },
  { href: "/admin/writing", label: "Đề Viết" },
  { href: "/admin/scoring", label: "Bảng quy đổi điểm" },
  { href: "/admin/words", label: "Duyệt từ vựng" },
];

export function AdminNav() {
  const pathname = usePathname();
  const active = (href: string) =>
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)) || (href === "/admin/courses" && pathname.startsWith("/admin/lessons"));

  return (
    <nav aria-label="Quản trị" className="flex gap-1 overflow-x-auto md:flex-col md:gap-1.5">
      {ITEMS.map((item) => {
        const isActive = active(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`group flex items-center justify-between whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 ${
              isActive
                ? "bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-md shadow-sky-950/40 ring-1 ring-sky-400/30"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span>{item.label}</span>
            {isActive && <span className="h-1.5 w-1.5 rounded-full bg-orange-400 ring-2 ring-orange-400/40" />}
          </Link>
        );
      })}
      <Link
        href="/dashboard"
        className="mt-1 whitespace-nowrap rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-center text-xs font-semibold text-sky-300 transition-all duration-150 hover:border-sky-400/40 hover:bg-sky-500/15 hover:text-white md:mt-4"
      >
        ← Về trang học viên
      </Link>
    </nav>
  );
}
