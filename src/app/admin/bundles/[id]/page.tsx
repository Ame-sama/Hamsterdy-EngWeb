import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BundleForm } from "@/components/admin/BundleForm";
import { requireAdminPage } from "@/lib/admin";
import { bundleOptions, getBundleAdmin } from "@/lib/admin-content";

export const instant = false;
export const metadata: Metadata = { title: "Sửa bộ đề" };

export default async function EditBundlePage({ params }: PageProps<"/admin/bundles/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/bundles/${id}`);
  const bundle = await getBundleAdmin(id);
  if (!bundle) notFound();
  const options = await bundleOptions();
  const { id: bundleId, ...initial } = bundle;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/admin/bundles" className="text-sm text-blue-600 hover:underline">
        ← Bộ đề trọn bộ
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">{bundle.title}</h1>
      <BundleForm bundleId={bundleId} initial={initial} options={options} />
    </main>
  );
}
