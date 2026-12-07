"use client";

import { useMemo } from "react";
import { useWordLookup } from "@/components/dictionary/WordLookupProvider";

const WORD_RE = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;

/** The sentence of `text` that contains the character at `offset`. */
function sentenceAt(text: string, offset: number): string {
  const before = text.slice(0, offset);
  const start = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "));
  const rest = text.slice(offset);
  const endMatch = rest.match(/[.!?](?=\s|$)/);
  const end = endMatch?.index !== undefined ? offset + endMatch.index + 1 : text.length;
  return text.slice(start === -1 ? 0 : start + 2, end).trim();
}

/**
 * Renders text with each English word clickable. A single click handler on the
 * wrapper (event delegation) resolves the clicked word via [data-w].
 */
export function ClickableText({ text }: { text: string }) {
  const lookup = useWordLookup();

  const parts = useMemo(() => {
    const out: React.ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(WORD_RE)) {
      const start = m.index ?? 0;
      if (start > last) out.push(text.slice(last, start));
      out.push(
        <span key={start} data-w="" data-i={start}>
          {m[0]}
        </span>
      );
      last = start + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }, [text]);

  if (!lookup) return <>{text}</>;

  function onClick(e: React.MouseEvent<HTMLSpanElement>) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-w]");
    if (!el || !e.currentTarget.contains(el)) return;
    // Don't trigger parent actions (e.g. seeking from a transcript row).
    e.stopPropagation();
    e.preventDefault();
    lookup!.open({
      word: el.textContent ?? "",
      context: text,
      sentence: sentenceAt(text, Number(el.dataset.i ?? 0)),
      rect: el.getBoundingClientRect(),
    });
  }

  return (
    <span
      onClick={onClick}
      className="[&_[data-w]]:cursor-pointer [&_[data-w]]:decoration-2 [&_[data-w]]:underline-offset-4 [&_[data-w]:hover]:underline"
    >
      {parts}
    </span>
  );
}
