import type { Metadata } from "next";
import Link from "next/link";
import { BundleForm } from "@/components/admin/BundleForm";
import { requireAdminPage } from "@/lib/admin";
import { bundleOptions } from "@/lib/admin-content";

export const instant = false;
export const metadata: Metadata = { title: "Thêm bộ đề" };

export default async function NewBundlePage() {
  await requireAdminPage("/admin/bundles/new");
  const options = await bundleOptions();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/admin/bundles" className="text-sm text-blue-600 hover:underline">
        ← Bộ đề trọn bộ
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">Thêm bộ đề</h1>
      <BundleForm options={options} />
    </main>
  );
}
