import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { ToastProvider } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/auth";

// Admin pages read the session and fresh data on every request; they are
// allowed to block navigation rather than show an instant static shell.
export const instant = false;

// The session is read at request time, so the guard streams in behind Suspense
// (required with cacheComponents). Children render only after the role check;
// admin pages and APIs check the role again themselves.
async function AdminGuard({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return (
    <div className="flex min-h-full flex-1 flex-col bg-slate-50 md:flex-row">
      <aside className="shrink-0 bg-gradient-to-b from-[#0B132B] to-[#151E38] border-r border-slate-800/80 px-3 py-3 md:w-64 md:px-4 md:py-6">
        <div className="mb-2 flex items-center justify-between md:mb-6 md:block">
          <Link href="/admin" aria-label="HamStudy Admin" className="flex items-center gap-2 px-2">
            <Image src="/logo.png" alt="" width={36} height={36} className="h-8 w-8 drop-shadow-xs" />
            <Image src="/hamstudy.png" alt="HamStudy" width={113} height={24} className="h-5 w-auto brightness-110" />
            <span className="rounded-md bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-orange-400 ring-1 ring-orange-400/30 uppercase">
              Admin
            </span>
          </Link>
          <p className="hidden truncate px-2 pt-2 text-xs font-medium text-slate-400 md:flex md:items-center">
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400" />
            {user.fullName}
          </p>
        </div>
        <AdminNav />
      </aside>
      <ToastProvider>
        <div className="min-w-0 flex-1">{children}</div>
      </ToastProvider>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1">
          <div className="hidden w-60 bg-gray-900 md:block" />
          <div className="flex-1 p-8">
            <div className="h-8 w-56 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
