import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NAV_ITEMS } from "@/components/layout/nav-items";

export const metadata: Metadata = { title: "Sắp ra mắt" };

async function FeatureName({ searchParams }: { searchParams: PageProps<"/coming-soon">["searchParams"] }) {
  const { f } = await searchParams;
  // Only echo known section names.
  const name = NAV_ITEMS.find((i) => i.label === f)?.label;
  return <>{name ? `${name} sắp ra mắt` : "Tính năng sắp ra mắt"}</>;
}

export default function ComingSoonPage({ searchParams }: PageProps<"/coming-soon">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <div className="text-5xl" aria-hidden>
        🚧
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-gray-900">
        <Suspense fallback="Tính năng sắp ra mắt">
          <FeatureName searchParams={searchParams} />
        </Suspense>
      </h1>
      <p className="mt-2 text-gray-600">Chúng tôi đang hoàn thiện phần này. Bạn quay lại sau nhé!</p>
      <Link
        href="/dashboard"
        className="mt-6 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
      >
        Về trang chủ
      </Link>
    </main>
  );
}
