import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteExamButton } from "@/components/admin/DeleteExamButton";
import { ExamMetaForm } from "@/components/admin/ExamMetaForm";
import { ExamQuestions } from "@/components/admin/ExamQuestions";
import { requireAdminPage } from "@/lib/admin";
import { getExamAdmin, listLinkableLessons } from "@/lib/admin-exams";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Sửa đề thi" };

export default async function EditExamPage({ params }: PageProps<"/admin/exams/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/exams/${id}`);
  const [exam, lessons] = await Promise.all([getExamAdmin(id), listLinkableLessons()]);
  if (!exam) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <div>
        <Link href="/admin/exams" className="text-sm text-blue-600 hover:underline">
          ← Đề thi
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-gray-900">{exam.title}</h1>
          <DeleteExamButton examId={exam.id} title={exam.title} redirectTo="/admin/exams" />
        </div>
      </div>

      <ExamMetaForm
        examId={exam.id}
        initial={{
          title: exam.title,
          type: exam.type,
          skill: exam.skill,
          durationMin: exam.durationMin,
          level: exam.level,
          lessonId: exam.lessonId,
        }}
        lessons={lessons}
      />

      <ExamQuestions examId={exam.id} questions={exam.questions} submissionCount={exam.submissionCount} />
    </main>
  );
}
