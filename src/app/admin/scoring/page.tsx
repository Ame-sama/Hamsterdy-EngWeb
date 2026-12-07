import type { Metadata } from "next";
import { ScoringEditor } from "@/components/admin/ScoringEditor";
import { requireAdminPage } from "@/lib/admin";
import { loadScoringConfig } from "@/lib/scoring";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Bảng quy đổi điểm" };

export default async function AdminScoringPage() {
  await requireAdminPage("/admin/scoring");
  const { config, source } = await loadScoringConfig();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-semibold text-gray-900">Bảng quy đổi điểm</h1>
      {/* Remount when the stored tables change (after save or reset). */}
      <ScoringEditor key={`${source}:${JSON.stringify(config)}`} config={config} source={source} />
    </main>
  );
}
