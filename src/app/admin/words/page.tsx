import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/admin/Pagination";
import { WordReviewCard } from "@/components/admin/WordReviewCard";
import { requireAdminPage } from "@/lib/admin";
import { listReviewWords } from "@/lib/admin-words";
import { userListQuerySchema } from "@/lib/validation/admin";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Duyệt từ vựng" };

export default async function AdminWordsPage({ searchParams }: PageProps<"/admin/words">) {
  await requireAdminPage("/admin/words");
  const sp = await searchParams;
  const all = sp.filter === "all";
  const { page } = userListQuerySchema.parse({ q: "", page: typeof sp.page === "string" ? sp.page : 1 });
  const data = await listReviewWords(!all, page);

  const tab = (active: boolean) =>
    `px-3 py-1.5 text-sm ${active ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Duyệt từ vựng</h1>
          <p className="text-sm text-gray-500">Từ do AI tạo hoặc bị học viên báo sai nghĩa · {data.total} từ</p>
        </div>
        <nav aria-label="Bộ lọc" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
          <Link href="/admin/words" aria-current={!all ? "page" : undefined} className={tab(!all)}>
            Chờ duyệt
          </Link>
          <Link href="/admin/words?filter=all" aria-current={all ? "page" : undefined} className={tab(all)}>
            Tất cả
          </Link>
        </nav>
      </div>

      {data.rows.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-500 ring-1 ring-gray-200">
          {all ? "Chưa có từ nào do AI tạo hoặc bị báo sai." : "Không còn từ nào chờ duyệt."}
        </p>
      ) : (
        <ul className="space-y-3">
          {data.rows.map((w) => (
            // Keyed on the saved content so the editor resets after a refresh.
            <WordReviewCard key={`${w.id}:${JSON.stringify([w.ipa, w.meaningVi, w.senses, w.verified])}`} word={w} />
          ))}
        </ul>
      )}

      <Pagination basePath="/admin/words" page={data.page} pageCount={data.pageCount} params={all ? { filter: "all" } : {}} />
    </main>
  );
}
