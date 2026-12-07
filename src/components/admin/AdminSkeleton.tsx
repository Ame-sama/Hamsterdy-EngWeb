/** Placeholder shown while an admin page loads its data. */
export function AdminSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Đang tải">
      <div className="mb-6 h-8 w-56 animate-pulse rounded-lg bg-[#22242A]" />
      <div className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-[#22242A] p-4">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-11 animate-pulse rounded-xl bg-[#2A2D35]" />
        ))}
      </div>
    </main>
  );
}
