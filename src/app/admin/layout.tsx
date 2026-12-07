import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { ToastProvider } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/auth";

// Admin pages read the session and fresh data on every request; they are
// allowed to block navigation rather than show an instant static shell.
export const instant = false;

async function AdminGuard({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const initial = user.fullName.trim().charAt(0).toUpperCase() || "A";

  return (
    <div className="admin-dark flex min-h-full flex-1 flex-col bg-[#121316] text-slate-100 md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-white/[0.07] bg-[#1B1D21] px-4 py-3 md:sticky md:top-0 md:h-screen md:w-68 md:overflow-y-auto md:border-r md:border-b-0 md:px-4 md:py-5">
        <div className="mb-3 flex items-center justify-between md:mb-6">
          <Link href="/admin" aria-label="HamStudy Admin" className="flex items-center gap-2.5 px-1">
            <Image src="/logo.png" alt="" width={34} height={34} className="h-8 w-8" />
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-extrabold tracking-tight text-white">HamStudy</span>
              <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-orange-400 ring-1 ring-orange-400/30 uppercase">
                Admin
              </span>
            </div>
          </Link>
        </div>

        <AdminNav />

        {/* Desktop Admin User Card */}
        <div className="mt-4 hidden items-center gap-3 rounded-xl border border-white/[0.07] bg-[#22242A] p-3 md:flex">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-display text-sm font-bold text-sky-300 ring-1 ring-sky-400/30">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>Quản trị viên</span>
            </p>
          </div>
        </div>
      </aside>

      <ToastProvider>
        <div className="min-w-0 flex-1 bg-[#121316]">{children}</div>
      </ToastProvider>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1 bg-[#121316]">
          <div className="hidden w-68 border-r border-white/[0.07] bg-[#1B1D21] md:block" />
          <div className="flex-1 p-8">
            <div className="h-8 w-56 animate-pulse rounded-lg bg-[#22242A]" />
          </div>
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
