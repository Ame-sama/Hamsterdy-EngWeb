import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { estimateLabel, OPTION_LETTERS, SKILL_LABEL, TYPE_LABEL } from "@/components/exams/labels";
import { getCurrentUser } from "@/lib/auth";
import { getExamResult } from "@/lib/exams";
import { BackLink } from "@/components/ui/BackLink";

// Resolve the result before streaming starts so an unknown id returns a real 404.
export const instant = false;

export const metadata = { title: "Kết quả bài thi" };

export default async function ExamResultPage({ params }: PageProps<"/exams/[id]/result/[attemptId]">) {
  const { id, attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/${encodeURIComponent(id)}/result/${encodeURIComponent(attemptId)}`);

  // Only the owner's submitted attempt has a result; answers/explanations live only here.
  const result = await getExamResult(user.id, attemptId);
  if (!result || result.exam.id !== id) notFound();

  const wrong = result.total - result.correct;
  const blank = result.total - result.answered;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <BackLink href={`/exams/${id}`}>{result.exam.title}</BackLink>

      <section className="mt-4 rounded-2xl bg-white p-6 ring-1 ring-gray-200 sm:p-8">
        <div className="flex gap-2 text-xs font-medium">
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">{TYPE_LABEL[result.exam.type]}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">{SKILL_LABEL[result.exam.skill]}</span>
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-gray-900">Kết quả bài thi</h1>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-blue-50 p-5 text-center">
            <p className="text-sm text-blue-800">Điểm</p>
            <p className="mt-1 text-4xl font-bold text-blue-700">{result.percent}%</p>
          </div>
          {result.estimated && (
            <div className="rounded-xl bg-amber-50 p-5 text-center">
              <p className="text-sm text-amber-800">Điểm ước tính · {estimateLabel(result.estimated.scale, result.exam.skill)}</p>
              <p className="mt-1 text-4xl font-bold text-amber-700">
                {result.estimated.value}
                <span className="text-base font-medium text-amber-600"> / {result.estimated.max}</span>
              </p>
            </div>
          )}
        </div>
        {result.estimated && (
          <p className="mt-2 text-xs text-gray-500">
            Quy đổi theo bảng ước tính tham khảo, không phải điểm thi chính thức.
          </p>
        )}

        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-green-50 p-3">
            <dt className="text-xs text-green-800">Đúng</dt>
            <dd className="text-2xl font-semibold text-green-700">{result.correct}</dd>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <dt className="text-xs text-red-800">Sai</dt>
            <dd className="text-2xl font-semibold text-red-700">{wrong}</dd>
          </div>
          <div className="rounded-xl bg-gray-100 p-3">
            <dt className="text-xs text-gray-700">Bỏ trống</dt>
            <dd className="text-2xl font-semibold text-gray-700">{blank}</dd>
          </div>
        </dl>
        <p className="mt-2 text-center text-xs text-gray-500">Câu bỏ trống được tính là sai.</p>
      </section>

      <h2 className="mt-8 mb-3 text-lg font-semibold text-gray-900">Đáp án chi tiết</h2>
      <ol className="space-y-4">
        {result.questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <div className="flex items-start justify-between gap-3">
              <p className="text-gray-900">
                <span className="font-semibold">Câu {i + 1}.</span> {q.content}
              </p>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  q.correct
                    ? "bg-green-50 text-green-700"
                    : q.chosenIndex === null
                      ? "bg-gray-100 text-gray-600"
                      : "bg-red-50 text-red-700"
                }`}
              >
                {q.correct ? "Đúng" : q.chosenIndex === null ? "Bỏ trống" : "Sai"}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5">
              {q.options.map((opt, oi) => {
                const isCorrect = oi === q.correctIndex;
                const isChosen = oi === q.chosenIndex;
                return (
                  <li
                    key={oi}
                    className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
                      isCorrect
                        ? "bg-green-50 text-green-900 ring-1 ring-green-300"
                        : isChosen
                          ? "bg-red-50 text-red-900 ring-1 ring-red-300"
                          : "text-gray-700"
                    }`}
                  >
                    <span className="font-semibold">{OPTION_LETTERS[oi]}.</span>
                    <span className="flex-1">{opt}</span>
                    {isCorrect && <span className="text-xs font-medium">Đáp án đúng</span>}
                    {isChosen && !isCorrect && <span className="text-xs font-medium">Bạn chọn</span>}
                  </li>
                );
              })}
            </ul>
            {q.explanation && (
              <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
                <span className="font-medium">Giải thích: </span>
                {q.explanation}
              </p>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-8 flex justify-center gap-3">
        <Link
          href={`/exams/${id}`}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Làm lại
        </Link>
        <Link
          href="/exams"
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
        >
          Đề thi khác
        </Link>
      </div>
    </main>
  );
}
