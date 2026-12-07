import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { requireAdminPage } from "@/lib/admin";
import { listCoursesAdmin } from "@/lib/admin-courses";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Quản lý khóa học" };

const DATE = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function getLevelBadge(level: string) {
  const norm = level.trim().toUpperCase();
  if (norm.startsWith("C")) {
    return "bg-orange-50 text-orange-700 ring-1 ring-orange-200/80";
  }
  if (norm.startsWith("B2")) {
    return "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80";
  }
  if (norm.startsWith("B1") || norm.startsWith("B")) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80";
  }
  return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
}

export default async function AdminCoursesPage() {
  await requireAdminPage("/admin/courses");
  const courses = await listCoursesAdmin();

  const totalCourses = courses.length;
  const totalLessons = courses.reduce((sum, c) => sum + (c.lessonCount || 0), 0);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="mb-1 text-xs font-semibold text-sky-600">
            Trang quản trị &gt; <span className="text-slate-500">Khóa học</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Quản lý khóa học</h1>
          <p className="mt-1 text-sm text-slate-500">
            Xem danh sách, quản lý cấu trúc bài giảng và nội dung học tập.
          </p>
        </div>
        <Link
          href="/admin/courses/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-amber-600 hover:to-orange-600 hover:shadow-lg hover:shadow-orange-500/35 active:translate-y-0"
        >
          <span className="text-base leading-none">+</span> Thêm khóa học
        </Link>
      </div>

      {/* Quick Stat Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-white to-sky-50/40 p-4 shadow-xs ring-1 ring-sky-200/70">
          <p className="text-xs font-medium text-slate-500">Tổng khóa học</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-800 tabular-nums">
            {totalCourses} <span className="text-xs font-semibold text-slate-500">khóa</span>
          </p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-white to-orange-50/40 p-4 shadow-xs ring-1 ring-orange-200/70">
          <p className="text-xs font-medium text-slate-500">Tổng số bài học</p>
          <p className="mt-1 text-2xl font-extrabold text-orange-600 tabular-nums">
            {totalLessons} <span className="text-xs font-semibold text-slate-500">bài</span>
          </p>
        </div>
        <div className="col-span-2 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500">Trạng thái dữ liệu</p>
          <p className="mt-1 flex items-center gap-2 text-sm font-bold text-slate-800">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
            Hệ thống ổn định
          </p>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-xs ring-1 ring-slate-200">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-600">
            📚
          </div>
          <p className="mt-3 font-semibold text-slate-900">Chưa có khóa học nào</p>
          <p className="mt-1 text-sm text-slate-500">Bắt đầu bằng cách thêm khóa học đầu tiên của bạn.</p>
          <Link
            href="/admin/courses/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-sky-700"
          >
            + Thêm khóa học
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/90">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Tên khóa học</th>
                  <th className="px-5 py-3.5">Trình độ</th>
                  <th className="px-5 py-3.5 text-right">Số bài</th>
                  <th className="px-5 py-3.5">Cập nhật</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr
                    key={c.id}
                    className="group transition-colors duration-150 hover:bg-gradient-to-r hover:from-sky-50/50 hover:via-sky-50/25 hover:to-orange-50/20"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/courses/${c.id}`}
                        className="font-semibold text-slate-900 transition-colors group-hover:text-sky-600 group-hover:underline"
                      >
                        {c.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getLevelBadge(
                          c.level
                        )}`}
                      >
                        {c.level}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-700">
                      {c.lessonCount}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {DATE.format(new Date(c.updatedAt))}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/courses/${c.id}`}
                          className="rounded-lg bg-sky-50/80 px-3 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200/80 shadow-2xs transition-all duration-150 hover:bg-sky-600 hover:text-white hover:ring-sky-600 hover:shadow-xs"
                        >
                          Sửa
                        </Link>
                        <DeleteButton url={`/api/admin/courses/${c.id}`} kind="course" name={c.title} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
