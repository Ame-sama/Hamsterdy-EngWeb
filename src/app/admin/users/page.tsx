import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/admin/Pagination";
import { UserActions } from "@/components/admin/UserActions";
import { requireAdminPage } from "@/lib/admin";
import { listUsersAdmin } from "@/lib/admin-users";
import { userListQuerySchema } from "@/lib/validation/admin";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Quản lý tài khoản" };

const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short" });

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requireAdminPage("/admin/users");
  const sp = await searchParams;
  const { q, page } = userListQuerySchema.parse({
    q: typeof sp.q === "string" ? sp.q : "",
    page: typeof sp.page === "string" ? sp.page : 1,
  });
  const data = await listUsersAdmin(q, page);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Tài khoản</h1>
          <p className="text-sm text-gray-500">{data.total} tài khoản{q ? " phù hợp" : ""}</p>
        </div>
        <form role="search" action="/admin/users" className="flex w-full gap-2 sm:w-auto">
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="Tìm theo tên hoặc email"
            aria-label="Tìm theo tên hoặc email"
            className="min-w-0 flex-1 rounded-lg border-0 bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-gray-300 focus:ring-2 focus:ring-blue-500 sm:w-72"
          />
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            Tìm
          </button>
        </form>
      </div>

      {data.rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">
          {q ? "Không tìm thấy tài khoản phù hợp với từ khóa tìm kiếm." : "Chưa có tài khoản nào."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-gray-200">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Họ tên · Email</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 text-right font-medium">Chuỗi ngày</th>
                <th className="px-4 py-3 font-medium">Ngày tạo</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.rows.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${u.id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">
                      {u.fullName}
                    </Link>
                    {u.id === admin.id && <span className="ml-2 text-xs text-gray-400">(bạn)</span>}
                    <p className="text-xs text-gray-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        u.status === "ACTIVE" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                      }`}
                    >
                      {u.status === "ACTIVE" ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700">{u.streak} ngày</td>
                  <td className="px-4 py-3 text-gray-700">{dateFmt.format(new Date(u.createdAt))}</td>
                  <td className="px-4 py-3">
                    <UserActions userId={u.id} fullName={u.fullName} role={u.role} status={u.status} isSelf={u.id === admin.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination basePath="/admin/users" page={data.page} pageCount={data.pageCount} params={q ? { q } : {}} />
    </main>
  );
}
