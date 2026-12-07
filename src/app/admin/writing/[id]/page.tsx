import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WritingPromptForm } from "@/components/admin/WritingPromptForm";
import { requireAdminPage } from "@/lib/admin";
import { getWritingPromptAdmin } from "@/lib/admin-content";

export const instant = false;
export const metadata: Metadata = { title: "Sửa đề Viết" };

export default async function EditWritingPromptPage({ params }: PageProps<"/admin/writing/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/writing/${id}`);
  const prompt = await getWritingPromptAdmin(id);
  if (!prompt) notFound();
  const { id: promptId, ...initial } = prompt;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/admin/writing" className="text-sm text-blue-600 hover:underline">
        ← Đề Viết
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">{prompt.title}</h1>
      <WritingPromptForm promptId={promptId} initial={initial} />
    </main>
  );
}
