"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { WordEntry } from "@/lib/word-entry";
import { WordPopup } from "@/components/dictionary/WordPopup";

export type LookupTarget = {
  word: string;
  context: string;
  /** The sentence containing the word (saved with flashcards). */
  sentence: string;
  /** Viewport rect of the clicked word, used to place the desktop popup. */
  rect: DOMRect;
};

type LookupContextValue = { open: (target: LookupTarget) => void };

const LookupContext = createContext<LookupContextValue | null>(null);

export function useWordLookup() {
  return useContext(LookupContext);
}

/** Hosts the single word popup for a page and caches lookups client-side. */
export function WordLookupProvider({
  children,
  onOpen,
  lessonId,
}: {
  children: React.ReactNode;
  onOpen?: () => void;
  /** Recorded as the source lesson of saved cards. */
  lessonId?: string;
}) {
  const [target, setTarget] = useState<LookupTarget | null>(null);
  const [cache] = useState(() => new Map<string, WordEntry>());
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  const open = useCallback((t: LookupTarget) => {
    onOpenRef.current?.();
    setTarget(t);
  }, []);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <LookupContext value={value}>
      {children}
      {target && (
        <WordPopup
          key={`${target.word}|${target.rect.top}|${target.rect.left}`}
          target={target}
          cache={cache}
          lessonId={lessonId}
          onClose={() => setTarget(null)}
        />
      )}
    </LookupContext>
  );
}
