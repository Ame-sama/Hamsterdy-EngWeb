import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityCharts } from "@/components/admin/ActivityCharts";
import { ExportReportButton } from "@/components/admin/ExportReportButton";
import { requireAdminPage } from "@/lib/admin";
import { getAdminOverview } from "@/lib/admin-stats";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Tổng quan quản trị" };

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-gray-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

async function Overview() {
  await requireAdminPage("/admin");
  const o = await getAdminOverview();
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          label="Tổng người dùng"
          value={o.totalUsers.toLocaleString("vi-VN")}
          hint={`${o.totalStudents} học viên · ${o.lockedUsers} bị khóa`}
        />
        <Stat label="Lượt học" value={o.studySessions.toLocaleString("vi-VN")} hint="Số ngày-học viên có hoạt động" />
        <Stat
          label="Điểm trung bình"
          value={o.avgScore == null ? "—" : `${o.avgScore}%`}
          hint={`${o.examsTaken.toLocaleString("vi-VN")} bài thi đã chấm`}
        />
      </div>
      <div className="mt-5">
        <ActivityCharts series={o.series} />
      </div>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-200" />
        ))}
      </div>
      <div className="mt-5 h-80 animate-pulse rounded-2xl bg-gray-200" />
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Tổng quan</h1>
        <ExportReportButton />
      </div>
      <Suspense fallback={<OverviewSkeleton />}>
        <Overview />
      </Suspense>
    </main>
  );
}
