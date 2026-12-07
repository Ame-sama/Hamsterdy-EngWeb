import { notFound, redirect } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { WritingEditor } from "@/components/writing/WritingEditor";
import { getCurrentUser } from "@/lib/auth";
import { getWritingPrompt } from "@/lib/writing";
import { WRITING_KIND_LABEL } from "@/lib/writing-shared";
import { ActivityPing } from "@/components/goals/ActivityPing";
import { BackLink } from "@/components/ui/BackLink";

// Resolve the prompt before streaming starts so a bad id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/skills/writing/[id]">) {
  const p = await getWritingPrompt((await params).id);
  return { title: p ? `Viết: ${p.title}` : "Kỹ năng Viết" };
}

export default async function WritingPromptPage({ params }: PageProps<"/skills/writing/[id]">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/login?next=/skills/writing/${encodeURIComponent(id)}`);
  const prompt = await getWritingPrompt(id);
  if (!prompt) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:py-10">
      <ActivityPing kind="WRITING" />
      <BackLink href={`/skills/writing?level=${prompt.level}`}>Kỹ năng · Viết</BackLink>
      <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">{prompt.level}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">{WRITING_KIND_LABEL[prompt.kind] ?? prompt.kind}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">
            {prompt.minWords}–{prompt.maxWords} từ
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-gray-900">{prompt.title}</h1>
        <div className="mt-3">
          <Markdown>{prompt.prompt}</Markdown>
        </div>
        {prompt.sampleAnswer && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-blue-600">Xem bài mẫu</summary>
            <p className="mt-2 whitespace-pre-line rounded-lg bg-gray-50 p-3 text-gray-700">{prompt.sampleAnswer}</p>
          </details>
        )}
      </section>
      <WritingEditor promptId={prompt.id} minWords={prompt.minWords} maxWords={prompt.maxWords} />
    </main>
  );
}
