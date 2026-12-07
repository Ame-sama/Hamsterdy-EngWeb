"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { NAV_ITEMS, type NavItem } from "@/components/layout/nav-items";
import {
  AwardIcon,
  FilmIcon,
  HomeIcon,
  LayersIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/ui/Icons";

function isActive(pathname: string, item: NavItem) {
  return [item.href.split("?")[0], ...(item.match ?? [])].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

function NavIcon({ href }: { href: string }) {
  if (href.startsWith("/dashboard")) return <HomeIcon size={15} />;
  if (href.startsWith("/entertainment")) return <FilmIcon size={15} />;
  if (href.startsWith("/skills")) return <TargetIcon size={15} />;
  if (href.startsWith("/exams")) return <AwardIcon size={15} />;
  if (href.startsWith("/flashcards")) return <LayersIcon size={15} />;
  return <SparklesIcon size={15} />;
}

export function AppHeader({ userMenu }: { userMenu: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-2xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Đóng menu" : "Mở menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="-ml-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 md:hidden"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>

        <Link href="/dashboard" aria-label="HamStudy – Trang chủ" className="flex shrink-0 items-center gap-2">
          <Image src="/logo.png" alt="" width={40} height={40} priority className="h-9 w-9 drop-shadow-2xs" />
          <Image src="/hamstudy.png" alt="HamStudy" width={132} height={28} priority style={{ width: "auto" }} className="h-6 w-auto sm:h-7" />
        </Link>

        <nav aria-label="Điều hướng chính" className="ml-6 hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`ease-pro inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                  active
                    ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200/90 shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <NavIcon href={item.href} />
                <span>{item.label}</span>
                {active && <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {userMenu}
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Điều hướng di động" className="space-y-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <NavIcon href={item.href} />
                  <span>{item.label}</span>
                </span>
                {active && <span className="h-2 w-2 rounded-full bg-orange-500" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
