import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserActions } from "@/components/admin/UserActions";
import { SKILL_LABEL } from "@/components/exams/labels";
import { requireAdminPage } from "@/lib/admin";
import { getUserHistory, HISTORY_LIMIT } from "@/lib/admin-users";
import type { ExamSkill } from "@/lib/scoring";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Lịch sử học viên" };

const dateTimeFmt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-gray-900">{value}</p>
    </div>
  );
}

export default async function AdminUserDetailPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const admin = await requireAdminPage(`/admin/users/${id}`);
  const data = await getUserHistory(id);
  if (!data) notFound();
  const { user, summary, history } = data;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link href="/admin/users" className="text-sm text-gray-500 hover:text-gray-900">
        ← Danh sách tài khoản
      </Link>
      <div className="mt-2 mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold text-gray-900">{user.fullName}</h1>
          <p className="text-sm text-gray-500">
            {user.email} · {user.role === "ADMIN" ? "Quản trị" : "Học viên"}
            {user.level ? ` · Trình độ ${user.level}` : ""} ·{" "}
            <span className={user.status === "ACTIVE" ? "text-green-700" : "text-red-700"}>
              {user.status === "ACTIVE" ? "Hoạt động" : "Đã khóa"}
            </span>
          </p>
        </div>
        <UserActions userId={user.id} fullName={user.fullName} role={user.role} status={user.status} isSelf={user.id === admin.id} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Chuỗi ngày học" value={`${user.streak} 🔥`} />
        <Stat label="Số ngày học" value={summary.studyDays} />
        <Stat label="Phút xem video" value={summary.watchMin} />
        <Stat label="Phút đọc" value={summary.readMin} />
        <Stat label="Bài đã làm" value={summary.resultCount} />
        <Stat label="Điểm TB bài thi" value={summary.avgExamScore == null ? "—" : `${summary.avgExamScore}%`} />
      </div>

      <h2 className="mt-8 mb-3 font-semibold text-gray-900">
        Bài thi & bài học đã hoàn thành
        {summary.resultCount > HISTORY_LIMIT && (
          <span className="ml-2 text-sm font-normal text-gray-500">({HISTORY_LIMIT} bài gần nhất)</span>
        )}
      </h2>
      {history.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">Học viên chưa hoàn thành bài nào.</p>
      ) : (
        <ul className="space-y-2">
          {history.map((h) => (
            <li key={h.id} className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{h.title}</p>
                  <p className="text-xs text-gray-500">
                    {h.kind === "EXAM" ? "Bài thi" : "Luyện nói"}
                    {h.skill ? ` · ${SKILL_LABEL[h.skill as ExamSkill] ?? h.skill}` : ""}
                    {h.lessonTitle ? ` · Bài học: ${h.lessonTitle}` : ""} · {dateTimeFmt.format(new Date(h.createdAt))}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold tabular-nums text-gray-900">{Math.round(h.score * 10) / 10}%</p>
                  <p className="text-xs text-gray-500">
                    {h.correct != null && h.total != null ? `${h.correct}/${h.total} câu đúng` : ""}
                    {h.bandScore != null ? ` · Ước tính ${h.bandScore}` : ""}
                  </p>
                </div>
              </div>
              {h.aiFeedback && (
                <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-sm whitespace-pre-line text-blue-900">
                  <span className="font-medium">Nhận xét AI: </span>
                  {h.aiFeedback}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
