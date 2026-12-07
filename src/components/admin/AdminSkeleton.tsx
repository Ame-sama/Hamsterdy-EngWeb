/** Placeholder shown while an admin page loads its data. */
export function AdminSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8" aria-busy="true" aria-label="Đang tải">
      <div className="mb-5 h-8 w-56 animate-pulse rounded bg-gray-200" />
      <div className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-gray-200">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded bg-gray-100" />
        ))}
      </div>
    </main>
  );
}
