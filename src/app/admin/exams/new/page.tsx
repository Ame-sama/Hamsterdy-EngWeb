import type { Metadata } from "next";
import Link from "next/link";
import { ExamMetaForm } from "@/components/admin/ExamMetaForm";
import { requireAdminPage } from "@/lib/admin";
import { listLinkableLessons } from "@/lib/admin-exams";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Thêm đề thi" };

export default async function NewExamPage() {
  await requireAdminPage("/admin/exams/new");
  const lessons = await listLinkableLessons();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Link href="/admin/exams" className="text-sm text-blue-600 hover:underline">
        ← Đề thi
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">Thêm đề thi</h1>
      <ExamMetaForm lessons={lessons} />
      <p className="mt-3 text-sm text-gray-500">Sau khi tạo, bạn có thể thêm câu hỏi hoặc nhập từ CSV.</p>
    </main>
  );
}
