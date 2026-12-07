import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/ui/BackLink";
import { SKILL_LABEL, TYPE_LABEL } from "@/components/exams/labels";
import { StartExamButton } from "@/components/exams/StartExamButton";
import { getCurrentUser } from "@/lib/auth";
import { getActiveAttempt, getExamSummary, lessonHrefOf } from "@/lib/exams";

// Resolve the exam before streaming starts so an unknown id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/exams/[id]">) {
  const exam = await getExamSummary((await params).id);
  return { title: exam?.title ?? "Đề thi" };
}

export default async function ExamIntroPage({ params }: PageProps<"/exams/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/${encodeURIComponent(id)}`);
  const exam = await getExamSummary(id);
  if (!exam) notFound();
  // Listening questions attached to a video are taken under that video.
  const lessonHref = lessonHrefOf(exam);
  if (lessonHref) redirect(lessonHref);
  const active = await getActiveAttempt(user.id, exam.id);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <BackLink href="/exams">Tất cả đề thi</BackLink>
      <div className="mt-4 rounded-2xl bg-white p-6 ring-1 ring-gray-200 sm:p-8">
        <div className="flex gap-2 text-xs font-medium">
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">{TYPE_LABEL[exam.type]}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">{SKILL_LABEL[exam.skill]}</span>
        </div>
        <h1 className="mt-3 text-2xl font-semibold text-gray-900">{exam.title}</h1>

        <dl className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-gray-50 p-4">
            <dt className="text-xs text-gray-500">Số câu</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900">{exam.questionCount}</dd>
          </div>
          <div className="rounded-xl bg-gray-50 p-4">
            <dt className="text-xs text-gray-500">Thời gian</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900">{exam.durationMin} phút</dd>
          </div>
        </dl>

        <ul className="mt-6 list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>Đồng hồ bắt đầu chạy khi bạn bấm Bắt đầu và không dừng khi tải lại trang.</li>
          <li>Đáp án được tự động lưu mỗi 15 giây.</li>
          <li>Hết giờ, bài sẽ được nộp với những đáp án đã lưu; câu bỏ trống tính sai.</li>
          {exam.type !== "QUIZ" && <li>Điểm quy đổi {TYPE_LABEL[exam.type]} chỉ là điểm ước tính để tham khảo.</li>}
        </ul>

        <div className="mt-6">
          {exam.questionCount === 0 ? (
            <p className="text-sm text-gray-500">Đề thi này chưa có câu hỏi.</p>
          ) : (
            <StartExamButton examId={exam.id} resume={!!active && "active" in active} />
          )}
        </div>
      </div>
    </main>
  );
}
