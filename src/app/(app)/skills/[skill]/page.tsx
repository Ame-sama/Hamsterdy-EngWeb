import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LevelChips } from "@/components/catalog/LevelChips";
import { SkillItemList } from "@/components/catalog/SkillItemList";
import { SkillLevelMemory } from "@/components/catalog/SkillLevelMemory";
import { getCurrentUser } from "@/lib/auth";
import { listSkillItems, skillProgressByLevel } from "@/lib/catalog";
import { isLevel, SKILL_LABEL, SKILL_SLUGS, type LessonSkill } from "@/lib/taxonomy";
import { BackLink } from "@/components/ui/BackLink";

const INTRO: Record<LessonSkill, string> = {
  LISTENING: "Nghe hội thoại (chỉ âm thanh) và trả lời câu hỏi ngay bên dưới; lời thoại mở sau khi bạn nộp bài.",
  SPEAKING: "Chọn chủ đề, ghi âm câu trả lời và nhận nhận xét từ AI.",
  READING: "Đọc bài theo cấp độ (bấm vào từ để tra nghĩa) và làm đề đọc hiểu.",
  WRITING: "Viết theo đề bài, AI chấm theo 4 tiêu chí và gợi ý sửa lỗi.",
  GRAMMAR: "Ôn chủ điểm ngữ pháp và làm quiz kiểm tra.",
};

// The slug is checked before streaming so an unknown one returns a real 404.
export const instant = false;

export function generateStaticParams() {
  return Object.keys(SKILL_SLUGS).map((skill) => ({ skill }));
}

export async function generateMetadata({ params }: PageProps<"/skills/[skill]">) {
  const skill = SKILL_SLUGS[(await params).skill];
  return { title: skill ? `Kỹ năng ${SKILL_LABEL[skill]}` : "Kỹ năng" };
}

async function SkillContent({
  slug,
  skill,
  searchParams,
}: {
  slug: string;
  skill: LessonSkill;
  searchParams: PageProps<"/skills/[skill]">["searchParams"];
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/skills/${slug}`);
  const { level: raw } = await searchParams;
  const level = isLevel(raw) ? raw : undefined;
  const [items, progress] = await Promise.all([listSkillItems(user.id, skill, level), skillProgressByLevel(user.id, skill)]);

  return (
    <>
      <SkillLevelMemory skill={skill} slug={slug} hasLevel={!!raw}>
        <LevelChips basePath={`/skills/${slug}`} current={level} counts={progress} />
      </SkillLevelMemory>
      <p className="mt-3 text-xs text-gray-500">Số trên mỗi cấp độ: đã học / tổng.</p>
      <div className="mt-5">
        <SkillItemList items={items} empty={level ? `Chưa có nội dung ${SKILL_LABEL[skill]} cấp độ ${level}.` : "Chưa có nội dung."} />
      </div>
    </>
  );
}

export default async function SkillPage({ params, searchParams }: PageProps<"/skills/[skill]">) {
  const slug = (await params).skill;
  const skill = SKILL_SLUGS[slug];
  // Only the five known skill slugs exist (checked before streaming: real 404).
  if (!skill) notFound();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <BackLink href="/skills">Kỹ năng</BackLink>
      <h1 className="mt-2 text-2xl font-semibold text-gray-900 sm:text-3xl">{SKILL_LABEL[skill]}</h1>
      <p className="mt-1 mb-5 text-sm text-gray-600">{INTRO[skill]}</p>
      <Suspense
        fallback={
          <div className="space-y-3" aria-busy="true">
            <div className="h-9 animate-pulse rounded-full bg-gray-200" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-200" />
            ))}
          </div>
        }
      >
        <SkillContent slug={slug} skill={skill} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
