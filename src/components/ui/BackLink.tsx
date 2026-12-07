import Link from "next/link";

/** "← Parent" link at the top of a page, styled as a small pill button. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-blue-700 shadow-sm ring-1 ring-blue-100 transition-all duration-150 hover:-translate-y-px hover:bg-blue-50 hover:text-blue-800 hover:shadow hover:ring-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:translate-y-0"
    >
      <span aria-hidden className="transition-transform duration-150 group-hover:-translate-x-0.5">
        ←
      </span>
      {children}
    </Link>
  );
}
