import ReactMarkdown, { type Components } from "react-markdown";

// Tailwind styling per element (no typography plugin). Raw HTML in the source
// is not rendered, which keeps admin-authored content safe.
const components: Components = {
  h1: (p) => <h2 className="mt-6 mb-3 text-2xl font-semibold text-gray-900 first:mt-0" {...p} />,
  h2: (p) => <h3 className="mt-6 mb-3 text-xl font-semibold text-gray-900 first:mt-0" {...p} />,
  h3: (p) => <h4 className="mt-5 mb-2 text-lg font-semibold text-gray-900" {...p} />,
  p: (p) => <p className="my-3 leading-7 text-gray-800" {...p} />,
  ul: (p) => <ul className="my-3 list-disc space-y-1 pl-6 text-gray-800" {...p} />,
  ol: (p) => <ol className="my-3 list-decimal space-y-1 pl-6 text-gray-800" {...p} />,
  li: (p) => <li className="leading-7" {...p} />,
  strong: (p) => <strong className="font-semibold text-gray-900" {...p} />,
  em: (p) => <em className="italic" {...p} />,
  blockquote: (p) => (
    <blockquote className="my-4 border-l-4 border-blue-300 bg-blue-50 px-4 py-2 text-gray-700" {...p} />
  ),
  code: (p) => <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm" {...p} />,
  a: ({ href, ...p }) => (
    <a href={href} className="text-blue-600 underline" target="_blank" rel="noopener noreferrer" {...p} />
  ),
};

export function Markdown({ children }: { children: string }) {
  return <ReactMarkdown components={components}>{children}</ReactMarkdown>;
}
