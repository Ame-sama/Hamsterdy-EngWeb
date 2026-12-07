import { notFound, redirect } from "next/navigation";
import { ExamTaker } from "@/components/exams/ExamTaker";
import { getCurrentUser } from "@/lib/auth";
import { bundleForExamAttempt } from "@/lib/bundles";
import { getLesson, resolveVideoSource } from "@/lib/courses";
import { getActiveAttempt, getExamSummary, lessonHrefOf } from "@/lib/exams";
import { ActivityPing } from "@/components/goals/ActivityPing";

// Resolve the exam and attempt before streaming so redirects/404s are real.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/exams/[id]/take">) {
  const exam = await getExamSummary((await params).id);
  return { title: exam ? `Làm bài: ${exam.title}` : "Làm bài" };
}

export default async function TakeExamPage({ params, searchParams }: PageProps<"/exams/[id]/take">) {
  const { id } = await params;
  const { bundle } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/${encodeURIComponent(id)}/take`);
  const exam = await getExamSummary(id);
  if (!exam) notFound();

  // Resume the in-progress attempt (deadline comes from the server, so a
  // reload doesn't reset the timer). No attempt -> back to the intro page.
  // ?bundle= must be the user's own full test that contains this exam.
  const bundleId = typeof bundle === "string" ? await bundleForExamAttempt(user.id, bundle, exam.id) : null;
  if (typeof bundle === "string" && !bundleId) notFound();
  const runHref = bundleId ? `/exams/bundles/run/${bundleId}` : undefined;
  // Outside a full test, listening questions attached to a video are taken under that video.
  const lessonHref = bundleId ? null : lessonHrefOf(exam);
  if (lessonHref) redirect(lessonHref);

  const attempt = await getActiveAttempt(user.id, exam.id);
  if (!attempt) redirect(runHref ?? `/exams/${exam.id}`);
  // Time ran out while away: it has just been graded from the saved answers.
  if ("expired" in attempt) redirect(runHref ?? `/exams/${exam.id}/result/${attempt.expired}`);

  // In a full test, a listening exam plays its lesson's audio above the questions.
  let audioUrl: string | null = null;
  if (bundleId && exam.skill === "LISTENING" && exam.lessonId) {
    const lesson = await getLesson(exam.lessonId);
    const source = lesson ? await resolveVideoSource(lesson.media).catch(() => null) : null;
    audioUrl = source?.kind === "FILE" ? source.url : null;
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-10">
      <ActivityPing kind="EXAM" />
      {audioUrl && (
        <audio controls preload="metadata" src={audioUrl} className="mt-4 w-full" aria-label="Bài nghe">
          Trình duyệt không hỗ trợ phát audio.
        </audio>
      )}
      <ExamTaker examId={exam.id} title={exam.title} data={attempt.active} afterSubmitHref={runHref} />
    </main>
  );
}
