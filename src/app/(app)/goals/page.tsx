import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GoalsBoard } from "@/components/goals/GoalsBoard";
import { getCurrentUser } from "@/lib/auth";
import { getGoalWeek } from "@/lib/goal-store";

export const metadata: Metadata = { title: "Mục tiêu học" };

async function Board() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/goals");
  const week = await getGoalWeek(user.id).catch((err) => {
    console.error("goals page failed", err);
    return null;
  });
  if (!week) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
        Không tải được mục tiêu. Vui lòng tải lại trang.
      </p>
    );
  }
  return <GoalsBoard initial={week} />;
}

export default function GoalsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Mục tiêu học</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Đặt lịch mẫu cho cả tuần, rồi sửa riêng từng ngày khi cần. Tiến độ được tính tự động từ hoạt động học của bạn.
      </p>
      <Suspense
        fallback={
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-gray-200" />
            ))}
          </div>
        }
      >
        <Board />
      </Suspense>
    </main>
  );
}
