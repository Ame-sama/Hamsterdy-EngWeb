import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CuesManager } from "@/components/admin/CuesManager";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { LessonForm } from "@/components/admin/LessonForm";
import { MediaManager } from "@/components/admin/MediaManager";
import { requireAdminPage } from "@/lib/admin";
import { getLessonAdmin } from "@/lib/admin-courses";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Sửa bài học" };

export default async function EditLessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/lessons/${id}`);
  const lesson = await getLessonAdmin(id);
  if (!lesson) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href={`/admin/courses/${lesson.courseId}`} className="text-sm text-blue-600 hover:underline">
        ← {lesson.courseTitle}
      </Link>
      <div className="mt-2 mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Sửa bài học</h1>
        <DeleteButton
          url={`/api/admin/lessons/${lesson.id}`}
          kind="lesson"
          name={lesson.title}
          redirectTo={`/admin/courses/${lesson.courseId}`}
        />
      </div>
      <LessonForm
        courseId={lesson.courseId}
        lessonId={lesson.id}
        initial={{
          title: lesson.title,
          lessonType: lesson.lessonType,
          order: lesson.order,
          content: lesson.content,
          section: lesson.section,
          skill: lesson.skill,
          level: lesson.level,
        }}
      />

      <div className="mt-6 space-y-6">
        {lesson.lessonType === "VIDEO" && <MediaManager lessonId={lesson.id} media={lesson.media} />}
        <CuesManager
          lessonId={lesson.id}
          lessonType={lesson.lessonType}
          cueCount={lesson.cueCount}
          firstCues={lesson.firstCues}
        />
      </div>
    </main>
  );
}
