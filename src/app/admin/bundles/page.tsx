import type { Metadata } from "next";
import Link from "next/link";
import { SimpleDeleteButton } from "@/components/admin/SimpleDeleteButton";
import { requireAdminPage } from "@/lib/admin";
import { listBundlesAdmin } from "@/lib/admin-content";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Quản lý bộ đề trọn bộ" };

export default async function AdminBundlesPage() {
  await requireAdminPage("/admin/bundles");
  const bundles = await listBundlesAdmin();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Bộ đề trọn bộ 4 kỹ năng</h1>
        <Link href="/admin/bundles/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          + Thêm bộ đề
        </Link>
      </div>
      {bundles.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">Chưa có bộ đề nào.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-gray-200">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tên bộ đề</th>
                <th className="px-4 py-3 font-medium">Dạng · Cấp độ</th>
                <th className="px-4 py-3 text-right font-medium">Lượt làm</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bundles.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/admin/bundles/${b.id}`} className="hover:text-blue-600">
                      {b.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {b.type}
                    {b.level && ` · ${b.level}`}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">{b.attempts}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      <Link href={`/admin/bundles/${b.id}`} className="text-sm font-medium text-blue-600 hover:underline">
                        Sửa
                      </Link>
                      <SimpleDeleteButton
                        url={`/api/admin/bundles/${b.id}`}
                        name={b.title}
                        message={
                          b.attempts
                            ? `Bộ đề có ${b.attempts} lượt làm; các lượt này sẽ bị xóa (điểm từng phần vẫn giữ trong lịch sử).`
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
