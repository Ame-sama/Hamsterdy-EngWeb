import type { LessonType } from "@/lib/courses";

export const LESSON_TYPE_LABEL: Record<LessonType, string> = {
  VIDEO: "Video",
  STORY: "Truyện",
  READING: "Bài đọc",
  GRAMMAR: "Ngữ pháp",
};

const STYLES: Record<LessonType, string> = {
  VIDEO: "bg-rose-50 text-rose-600",
  STORY: "bg-amber-50 text-amber-600",
  READING: "bg-emerald-50 text-emerald-600",
  GRAMMAR: "bg-indigo-50 text-indigo-600",
};

const PATHS: Record<LessonType, React.ReactNode> = {
  // play button
  VIDEO: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none" />
    </>
  ),
  // open book
  STORY: (
    <>
      <path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z" />
      <path d="M12 6v14.5" />
    </>
  ),
  // document
  READING: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  // pencil
  GRAMMAR: (
    <>
      <path d="M4 20l4-1 11-11-3-3L5 16z" />
      <path d="M14 6l3 3" />
    </>
  ),
};

export function LessonTypeIcon({ type, size = 40 }: { type: LessonType; size?: number }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl ${STYLES[type]}`}
      style={{ width: size, height: size }}
      title={LESSON_TYPE_LABEL[type]}
    >
      <svg
        width={size * 0.55}
        height={size * 0.55}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {PATHS[type]}
      </svg>
    </span>
  );
}
