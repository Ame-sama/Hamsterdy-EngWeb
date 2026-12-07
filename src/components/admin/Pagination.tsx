import Link from "next/link";

/** Prev/next pager that keeps the other query params. */
export function Pagination({
  basePath,
  page,
  pageCount,
  params,
}: {
  basePath: string;
  page: number;
  pageCount: number;
  params: Record<string, string>;
}) {
  if (pageCount <= 1) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams({ ...params, ...(p > 1 ? { page: String(p) } : {}) });
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const cls = "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-gray-300";
  return (
    <nav aria-label="Phân trang" className="mt-4 flex items-center justify-between gap-2 text-sm text-gray-600">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${cls} bg-white text-gray-700 hover:bg-gray-50`}>
          ← Trước
        </Link>
      ) : (
        <span className={`${cls} text-gray-300`}>← Trước</span>
      )}
      <span>
        Trang {page}/{pageCount}
      </span>
      {page < pageCount ? (
        <Link href={href(page + 1)} className={`${cls} bg-white text-gray-700 hover:bg-gray-50`}>
          Sau →
        </Link>
      ) : (
        <span className={`${cls} text-gray-300`}>Sau →</span>
      )}
    </nav>
  );
}
