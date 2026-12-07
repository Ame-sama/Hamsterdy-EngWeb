"use client";

// Error boundary for admin pages (data loading failures).
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <div role="alert" className="rounded-xl bg-white p-8 text-center ring-1 ring-red-200">
        <p className="font-medium text-red-700">Không tải được dữ liệu. Vui lòng thử lại.</p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Thử lại
        </button>
      </div>
    </main>
  );
}
