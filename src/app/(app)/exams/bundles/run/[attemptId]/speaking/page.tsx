import { notFound, redirect } from "next/navigation";
import { SpeakingPart } from "@/components/bundles/SpeakingPart";
import { getCurrentUser } from "@/lib/auth";
import { getBundleRun } from "@/lib/bundles";
import { getTopic } from "@/lib/speaking";
import { ActivityPing } from "@/components/goals/ActivityPing";

export const instant = false;
export const metadata = { title: "Thi trọn bộ · Nói" };

export default async function BundleSpeakingPage({ params }: PageProps<"/exams/bundles/run/[attemptId]/speaking">) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/bundles/run/${encodeURIComponent(attemptId)}/speaking`);
  const run = await getBundleRun(user.id, attemptId);
  if (!run) notFound();
  const runHref = `/exams/bundles/run/${run.attemptId}`;
  const part = run.parts.find((p) => p.skill === "SPEAKING")!;
  if (part.status !== "IN_PROGRESS" || !part.deadline) redirect(runHref);
  const topic = await getTopic(part.refId);
  if (!topic) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 sm:py-10">
      <ActivityPing kind="SPEAKING" />
      <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
        <p className="text-xs font-medium text-blue-700">Phần 4 · Nói</p>
        <h1 className="mt-1 text-xl font-semibold text-gray-900">{topic.title}</h1>
        <p className="mt-3 text-gray-800">{topic.prompt}</p>
      </section>
      <SpeakingPart topicId={topic.id} attemptId={run.attemptId} deadline={part.deadline} serverNow={run.serverNow} />
    </main>
  );
}
