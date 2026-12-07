import { notFound, redirect } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { WritingEditor } from "@/components/writing/WritingEditor";
import { getCurrentUser } from "@/lib/auth";
import { getWritingPart } from "@/lib/bundles";
import { getWritingPrompt } from "@/lib/writing";
import { ActivityPing } from "@/components/goals/ActivityPing";

export const instant = false;
export const metadata = { title: "Thi trọn bộ · Viết" };

export default async function BundleWritingPage({ params }: PageProps<"/exams/bundles/run/[attemptId]/writing">) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/bundles/run/${encodeURIComponent(attemptId)}/writing`);
  const data = await getWritingPart(user.id, attemptId);
  if (!data) notFound();
  const runHref = `/exams/bundles/run/${data.run.attemptId}`;
  const part = data.run.parts.find((p) => p.skill === "WRITING")!;
  // Not started, already submitted or expired: the run page shows the next step.
  if (part.status !== "IN_PROGRESS" || !part.deadline) redirect(runHref);
  const prompt = await getWritingPrompt(part.refId);
  if (!prompt) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:py-10">
      <ActivityPing kind="WRITING" />
      <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
        <p className="text-xs font-medium text-blue-700">Phần 3 · Viết</p>
        <h1 className="mt-1 text-xl font-semibold text-gray-900">{prompt.title}</h1>
        <div className="mt-3">
          <Markdown>{prompt.prompt}</Markdown>
        </div>
      </section>
      <WritingEditor
        promptId={prompt.id}
        minWords={prompt.minWords}
        maxWords={prompt.maxWords}
        bundle={{
          attemptId: data.run.attemptId,
          deadline: part.deadline,
          serverNow: data.run.serverNow,
          initialDraft: data.draft,
          doneHref: runHref,
        }}
      />
    </main>
  );
}
