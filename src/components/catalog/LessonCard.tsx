import Link from "next/link";
import type { CatalogLesson } from "@/lib/catalog";

/** Card for a film or story under Giải trí. */
export function LessonCard({ lesson }: { lesson: CatalogLesson }) {
  const isVideo = lesson.lessonType === "VIDEO";
  const meta = isVideo
    ? lesson.durationMin
      ? `${lesson.durationMin} phút`
      : "Video"
    : `${lesson.cueCount} đoạn`;

  return (
    <Link
      href={`/lessons/${lesson.id}`}
      className="group block h-full overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200 transition hover:shadow-md hover:ring-blue-300"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
        {lesson.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- external thumbnails (YouTube / storage)
          <img src={lesson.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center text-4xl ${
              isVideo ? "bg-gradient-to-br from-rose-500 to-orange-400" : "bg-gradient-to-br from-amber-400 to-emerald-500"
            }`}
            aria-hidden
          >
            {isVideo ? "🎬" : "📖"}
          </div>
        )}
        {lesson.done && (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
            Đã xem
          </span>
        )}
      </div>
      <div className="p-3">
        <div className="flex items-center gap-2 text-xs">
          {lesson.level && <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">{lesson.level}</span>}
          <span className="text-gray-500">{meta}</span>
        </div>
        <h3 className="mt-1.5 line-clamp-2 font-medium text-gray-900 group-hover:text-blue-700">{lesson.title}</h3>
      </div>
    </Link>
  );
}
