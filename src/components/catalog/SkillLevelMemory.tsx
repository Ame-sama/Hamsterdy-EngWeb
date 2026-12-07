"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { isLevel, type Level } from "@/lib/taxonomy";

// Last level picked per skill, kept per viewer in localStorage. Read through
// useSyncExternalStore so the server render ("no level") hydrates cleanly.
const key = (skill: string) => `engweb.level.${skill}`;
const listeners = new Set<() => void>();

function readLevel(skill: string): Level | null {
  try {
    const v = localStorage.getItem(key(skill));
    return isLevel(v) ? v : null;
  } catch {
    return null;
  }
}

function writeLevel(skill: string, level: string) {
  try {
    if (isLevel(level)) localStorage.setItem(key(skill), level);
    else localStorage.removeItem(key(skill));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function useStoredLevel(skill: string): Level | null {
  return useSyncExternalStore(subscribe, () => readLevel(skill), () => null);
}

/**
 * Wraps a skill page's level chips: remembers the level the learner clicks
 * (chips carry data-level) and, when the URL has no level, restores the last one.
 */
export function SkillLevelMemory({
  skill,
  slug,
  hasLevel,
  children,
}: {
  skill: string;
  slug: string;
  hasLevel: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const stored = useStoredLevel(skill);

  useEffect(() => {
    if (!hasLevel && stored) router.replace(`/skills/${slug}?level=${stored}`);
  }, [hasLevel, stored, router, slug]);

  return (
    <div
      onClickCapture={(e) => {
        const level = (e.target as HTMLElement).closest<HTMLElement>("[data-level]")?.dataset.level;
        if (level) writeLevel(skill, level);
      }}
    >
      {children}
    </div>
  );
}

/** Link to a skill page that opens at the learner's remembered level. */
export function SkillLink({
  skill,
  slug,
  className,
  children,
}: {
  skill: string;
  slug: string;
  className?: string;
  children: React.ReactNode;
}) {
  const stored = useStoredLevel(skill);
  return (
    <Link href={stored ? `/skills/${slug}?level=${stored}` : `/skills/${slug}`} className={className}>
      {children}
      {stored && <span className="mt-2 block text-xs text-blue-700">Cấp độ gần nhất: {stored}</span>}
    </Link>
  );
}
