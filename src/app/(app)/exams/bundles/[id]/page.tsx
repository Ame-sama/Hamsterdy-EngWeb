import { notFound, redirect } from "next/navigation";
import { BundleActionButton } from "@/components/bundles/BundleActionButton";
import { getCurrentUser } from "@/lib/auth";
import { activeBundleAttemptId, getBundleInfo, PART_LABEL } from "@/lib/bundles";
import { BackLink } from "@/components/ui/BackLink";

// Resolve the bundle before streaming so an unknown id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/exams/bundles/[id]">) {
  const b = await getBundleInfo((await params).id);
  return { title: b ? b.title : "Thi trọn bộ" };
}

export default async function BundleIntroPage({ params }: PageProps<"/exams/bundles/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/exams/bundles/${encodeURIComponent(id)}`);
  const bundle = await getBundleInfo(id);
  if (!bundle) notFound();
  const activeId = await activeBundleAttemptId(user.id, bundle.id);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 sm:py-10">
      <BackLink href="/exams?mode=full">Luyện thi · Trọn bộ 4 kỹ năng</BackLink>
      <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6">
        <div className="flex gap-2 text-xs font-medium">
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">{bundle.type}</span>
          {bundle.level && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700">{bundle.level}</span>}
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-gray-900">{bundle.title}</h1>
        <p className="mt-1 text-sm text-gray-500">Tổng thời gian khoảng {bundle.totalMin} phút</p>
        <ol className="mt-4 space-y-2">
          {bundle.parts.map((p, i) => (
            <li key={p.skill} className="flex items-start gap-3 rounded-xl bg-gray-50 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-medium text-gray-900">
                  {PART_LABEL[p.skill]} · {p.durationMin} phút
                </p>
                <p className="truncate text-sm text-gray-600">
                  {p.title}
                  {p.detail && ` · ${p.detail}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>Làm lần lượt Nghe → Đọc → Viết → Nói; mỗi phần có đồng hồ riêng.</li>
          <li>Có thể nghỉ giữa các phần. Đồng hồ chỉ chạy khi bạn bắt đầu một phần và không dừng khi tải lại trang.</li>
          <li>Kết quả là điểm ước tính cho từng kỹ năng và tổng.</li>
        </ul>
      </section>
      <BundleActionButton bundleId={bundle.id} label={activeId ? "Tiếp tục bài thi" : "Bắt đầu thi"} />
    </main>
  );
}
