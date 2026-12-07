import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityCharts } from "@/components/admin/ActivityCharts";
import { ExportReportButton } from "@/components/admin/ExportReportButton";
import { AwardIcon, SparklesIcon, UsersIcon } from "@/components/ui/Icons";
import { requireAdminPage } from "@/lib/admin";
import { getAdminOverview } from "@/lib/admin-stats";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Tổng quan quản trị" };

function Stat({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  accent: string;
}) {
  return (
    <div className="ease-pro rounded-2xl border border-white/[0.08] bg-[#22242A] p-5 transition duration-200 hover:border-white/[0.15] hover:bg-[#252830]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">{value}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accent}`}>
          <Icon size={18} />
        </span>
      </div>
      {hint && <p className="mt-2.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

async function Overview() {
  await requireAdminPage("/admin");
  const o = await getAdminOverview();
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat
          label="Tổng người dùng"
          value={o.totalUsers.toLocaleString("vi-VN")}
          hint={`${o.totalStudents} học viên · ${o.lockedUsers} bị khóa`}
          icon={UsersIcon}
          accent="bg-sky-500/15 text-sky-400 ring-sky-400/25"
        />
        <Stat
          label="Lượt học"
          value={o.studySessions.toLocaleString("vi-VN")}
          hint="Số ngày-học viên có hoạt động"
          icon={SparklesIcon}
          accent="bg-amber-500/15 text-amber-400 ring-amber-400/25"
        />
        <Stat
          label="Điểm trung bình"
          value={o.avgScore == null ? "—" : `${o.avgScore}%`}
          hint={`${o.examsTaken.toLocaleString("vi-VN")} bài thi đã chấm`}
          icon={AwardIcon}
          accent="bg-emerald-500/15 text-emerald-400 ring-emerald-400/25"
        />
      </div>
      <div className="mt-6">
        <ActivityCharts series={o.series} />
      </div>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#22242A]" />
        ))}
      </div>
      <div className="mt-6 h-80 animate-pulse rounded-2xl border border-white/[0.06] bg-[#22242A]" />
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">Tổng quan hệ thống</h1>
          <p className="mt-1 text-sm text-slate-400">Theo dõi hoạt động học tập, người dùng và kết quả thi.</p>
        </div>
        <ExportReportButton />
      </div>
      <Suspense fallback={<OverviewSkeleton />}>
        <Overview />
      </Suspense>
    </main>
  );
}
