import Link from "next/link";
import { ExamTaker } from "@/components/exams/ExamTaker";
import { StartExamButton } from "@/components/exams/StartExamButton";
import type { LessonQuiz as LessonQuizData } from "@/lib/exams";

/** Listening questions under a lesson video: start, take inline, then see the last score. */
export function LessonQuiz({ quiz }: { quiz: LessonQuizData }) {
  const { exam, active, last } = quiz;

  if (active) {
    return (
      <section aria-label="Câu hỏi nghe hiểu" className="mt-8">
        <ExamTaker examId={exam.id} title={`Câu hỏi: ${exam.title}`} data={active} inline />
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
      <p className="text-xs font-medium text-blue-700">Câu hỏi nghe hiểu</p>
      <h2 className="mt-1 text-lg font-semibold text-gray-900">{exam.title}</h2>
      <p className="mt-1 text-sm text-gray-600">
        {exam.questionCount} câu · {exam.durationMin} phút
      </p>

      {last ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-green-50 px-4 py-3 ring-1 ring-green-200">
          <p className="text-sm text-green-900">
            Lần gần nhất: <strong>{last.correct}/{last.total}</strong> câu đúng
          </p>
          <Link href={`/exams/${exam.id}/result/${last.attemptId}`} className="text-sm font-medium text-blue-700 hover:underline">
            Xem đáp án
          </Link>
        </div>
      ) : (
        <p className="mt-4 text-sm text-gray-600">
          Nghe xong rồi bấm bắt đầu để trả lời (vẫn nghe lại được khi làm). Đồng hồ chạy từ lúc bắt đầu; lời thoại mở sau khi bạn nộp bài.
        </p>
      )}

      <div className="mt-4">
        <StartExamButton examId={exam.id} resume={false} inline label={last ? "Làm lại" : "Bắt đầu trả lời"} />
      </div>
    </section>
  );
}
