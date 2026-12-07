import { notFound, redirect } from "next/navigation";
import { BundleActionButton } from "@/components/bundles/BundleActionButton";
import { BundleSummaryView } from "@/components/bundles/BundleSummaryView";
import { getCurrentUser } from "@/lib/auth";
import { getBundleRun, PART_LABEL } from "@/lib/bundles";
import { BackLink } from "@/components/ui/BackLink";

// Ownership is checked before streaming so others get a real 404.
export const instant = false;
export const metadata = { title: "Bài thi trọn bộ" };

const STATUS: Record<string, { label: string; cls: string }> = {
  NOT_STARTED: { label: "Chưa làm", cls: "bg-gray-100 text-gray-700" },
  IN_PROGRESS: { label: "Đang làm", cls: "bg-amber-100 text-amber-800" },
  DONE: { label: "Hoàn thành", cls: "bg-green-100 text-green-800" },
  EXPIRED: { label: "Hết giờ", cls: "bg-red-100 text-red-700" },
};

export default async function BundleRunPage({ params }: PageProps<"/exams/bundles/run/[attemptId]">) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/bundles/run/${encodeURIComponent(attemptId)}`);
  const run = await getBundleRun(user.id, attemptId);
  if (!run) notFound();
  const next = run.parts.find((p) => p.next);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:py-10">
      <BackLink href={`/exams/bundles/${run.bundle.id}`}>{run.bundle.title}</BackLink>
      <h1 className="text-2xl font-semibold text-gray-900">
        {run.status === "SUBMITTED" ? "Kết quả bài thi" : "Tiến trình bài thi"}
      </h1>

      {run.summary && <BundleSummaryView summary={run.summary} />}

      <ol className="space-y-2">
        {run.parts.map((p, i) => {
          const s = STATUS[p.status];
          return (
            <li key={p.skill} className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
              <div className="min-w-0">
                <p className="font-medium text-gray-900">
                  {i + 1}. {PART_LABEL[p.skill]} · {p.durationMin} phút
                </p>
                <p className="truncate text-sm text-gray-600">{p.title}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>{s.label}</span>
            </li>
          );
        })}
      </ol>

      {run.status === "IN_PROGRESS" && next && (
        <div className="space-y-2 rounded-2xl bg-blue-50 p-4">
          <p className="text-sm text-blue-900">
            {next.status === "IN_PROGRESS"
              ? `Phần ${PART_LABEL[next.skill]} đang tính giờ, hãy quay lại làm tiếp.`
              : `Phần tiếp theo: ${PART_LABEL[next.skill]} (${next.durationMin} phút). Bạn có thể nghỉ trước khi bắt đầu.`}
          </p>
          <BundleActionButton
            attemptId={run.attemptId}
            skill={next.skill}
            label={next.status === "IN_PROGRESS" ? `Tiếp tục phần ${PART_LABEL[next.skill]}` : `Bắt đầu phần ${PART_LABEL[next.skill]}`}
          />
        </div>
      )}
    </main>
  );
}
