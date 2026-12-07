import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonForm } from "@/components/admin/LessonForm";
import { requireAdminPage } from "@/lib/admin";
import { getCourseAdmin } from "@/lib/admin-courses";
import { defaultSection, defaultSkill, normalizeLevel } from "@/lib/taxonomy";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Thêm bài học" };

export default async function NewLessonPage({ params }: PageProps<"/admin/courses/[id]/lessons/new">) {
  const { id } = await params;
  await requireAdminPage(`/admin/courses/${id}/lessons/new`);
  const course = await getCourseAdmin(id);
  if (!course) notFound();
  const nextOrder = course.lessons.reduce((max, l) => Math.max(max, l.order), 0) + 1;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href={`/admin/courses/${course.id}`} className="text-sm text-blue-600 hover:underline">
        ← {course.title}
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">Thêm bài học</h1>
      <LessonForm
        courseId={course.id}
        initial={{
          title: "",
          lessonType: "GRAMMAR",
          order: nextOrder,
          content: "",
          section: defaultSection("GRAMMAR"),
          skill: defaultSkill("GRAMMAR"),
          level: normalizeLevel(course.level) ?? "A1",
        }}
      />
    </main>
  );
}
