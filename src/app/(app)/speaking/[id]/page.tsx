import { notFound, redirect } from "next/navigation";
import { SpeakingRecorder } from "@/components/speaking/SpeakingRecorder";
import { getCurrentUser } from "@/lib/auth";
import { getTopic } from "@/lib/speaking";
import { ActivityPing } from "@/components/goals/ActivityPing";
import { BackLink } from "@/components/ui/BackLink";

// Resolve the topic before streaming starts so an unknown id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/speaking/[id]">) {
  const topic = await getTopic((await params).id);
  return { title: topic?.title ?? "Luyện nói" };
}

export default async function SpeakingTopicPage({ params }: PageProps<"/speaking/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/speaking/${encodeURIComponent(id)}`);
  const topic = await getTopic(id);
  if (!topic) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <ActivityPing kind="SPEAKING" />
      <BackLink href="/skills/speaking">Tất cả chủ đề</BackLink>
      <div className="mb-4 mt-4 rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">{topic.level}</span>
        <h1 className="mt-2 text-xl font-semibold text-gray-900 sm:text-2xl">{topic.title}</h1>
        <p className="mt-3 text-gray-800">{topic.prompt}</p>
      </div>
      <SpeakingRecorder topicId={topic.id} />
    </main>
  );
}
