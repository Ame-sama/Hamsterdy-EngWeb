import type { Metadata } from "next";
import Link from "next/link";
import { SimpleDeleteButton } from "@/components/admin/SimpleDeleteButton";
import { requireAdminPage } from "@/lib/admin";
import { listWritingPromptsAdmin } from "@/lib/admin-content";
import { WRITING_KIND_LABEL } from "@/lib/writing-shared";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Quản lý đề Viết" };

export default async function AdminWritingPage() {
  await requireAdminPage("/admin/writing");
  const prompts = await listWritingPromptsAdmin();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Đề Viết</h1>
        <Link href="/admin/writing/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          + Thêm đề Viết
        </Link>
      </div>
      {prompts.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">Chưa có đề Viết nào.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-gray-200">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tên đề</th>
                <th className="px-4 py-3 font-medium">Cấp độ · Dạng</th>
                <th className="px-4 py-3 text-right font-medium">Số từ</th>
                <th className="px-4 py-3 text-right font-medium">Bài nộp</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {prompts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/admin/writing/${p.id}`} className="hover:text-blue-600">
                      {p.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {p.level} · {WRITING_KIND_LABEL[p.kind as keyof typeof WRITING_KIND_LABEL] ?? p.kind}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                    {p.minWords}–{p.maxWords}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">{p.submissions}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      <Link href={`/admin/writing/${p.id}`} className="text-sm font-medium text-blue-600 hover:underline">
                        Sửa
                      </Link>
                      <SimpleDeleteButton
                        url={`/api/admin/writing/${p.id}`}
                        name={p.title}
                        message={
                          p.submissions
                            ? `Đề này có ${p.submissions} bài nộp. Kết quả của học viên vẫn được giữ trong lịch sử.`
                            : "Thao tác này không thể hoàn tác."
                        }
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
