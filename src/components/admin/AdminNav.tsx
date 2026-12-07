"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftIcon,
  BookMarkedIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  LayersIcon,
  LayoutDashboardIcon,
  PenToolIcon,
  SlidersIcon,
  UsersIcon,
} from "@/components/ui/Icons";

type NavGroup = {
  title: string;
  items: { href: string; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[];
};

const GROUPS: NavGroup[] = [
  {
    title: "Hệ thống",
    items: [
      { href: "/admin", label: "Tổng quan", icon: LayoutDashboardIcon },
      { href: "/admin/users", label: "Tài khoản", icon: UsersIcon },
    ],
  },
  {
    title: "Nội dung học",
    items: [
      { href: "/admin/courses", label: "Khóa học & bài học", icon: BookOpenIcon },
      { href: "/admin/words", label: "Duyệt từ vựng", icon: BookMarkedIcon },
    ],
  },
  {
    title: "Thi cử & Chấm điểm",
    items: [
      { href: "/admin/exams", label: "Đề thi", icon: ClipboardCheckIcon },
      { href: "/admin/bundles", label: "Bộ đề 4 kỹ năng", icon: LayersIcon },
      { href: "/admin/writing", label: "Đề Viết", icon: PenToolIcon },
      { href: "/admin/scoring", label: "Bảng quy đổi điểm", icon: SlidersIcon },
    ],
  },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href ||
    (href !== "/admin" && pathname.startsWith(`${href}/`)) ||
    (href === "/admin/courses" && pathname.startsWith("/admin/lessons"));

  return (
    <nav aria-label="Quản trị" className="flex flex-1 flex-col gap-5">
      {/* Mobile horizontal scrollable nav */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 md:hidden">
        {GROUPS.flatMap((g) => g.items).map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`ease-pro inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition duration-150 ${
                active
                  ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30"
                  : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
        >
          <ArrowLeftIcon size={15} />
          <span>Học viên</span>
        </Link>
      </div>

      {/* Desktop grouped vertical nav */}
      <div className="hidden space-y-5 md:block">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`ease-pro group relative flex min-h-[40px] items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
                        active
                          ? "bg-sky-500/15 font-semibold text-sky-300 ring-1 ring-sky-400/30"
                          : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          size={16}
                          className={active ? "text-sky-400" : "text-slate-400 group-hover:text-slate-200"}
                        />
                        <span>{item.label}</span>
                      </span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-orange-400" aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-auto hidden pt-4 md:block">
        <Link
          href="/dashboard"
          className="ease-pro flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition duration-150 hover:border-sky-400/30 hover:bg-sky-500/10 hover:text-white"
        >
          <ArrowLeftIcon size={15} />
          <span>Về trang học viên</span>
        </Link>
      </div>
    </nav>
  );
}
