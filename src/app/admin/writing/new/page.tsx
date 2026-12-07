import type { Metadata } from "next";
import Link from "next/link";
import { WritingPromptForm } from "@/components/admin/WritingPromptForm";
import { requireAdminPage } from "@/lib/admin";

export const instant = false;
export const metadata: Metadata = { title: "Thêm đề Viết" };

export default async function NewWritingPromptPage() {
  await requireAdminPage("/admin/writing/new");
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/admin/writing" className="text-sm text-blue-600 hover:underline">
        ← Đề Viết
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">Thêm đề Viết</h1>
      <WritingPromptForm />
    </main>
  );
}
