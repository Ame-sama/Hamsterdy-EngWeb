import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/ui/BackLink";
import { LESSON_TYPE_LABEL, LessonTypeIcon } from "@/components/courses/LessonTypeIcon";
import { Markdown } from "@/components/Markdown";
import { getCurrentUser } from "@/lib/auth";
import { VideoLesson } from "@/components/video/VideoLesson";
import { ReadingLesson } from "@/components/reading/ReadingLesson";
import { lessonActivity, recordLessonView } from "@/lib/catalog";
import { SKILL_LABEL, slugForSkill, type LessonSkill } from "@/lib/taxonomy";
import { getLesson, resolveVideoSource, type Cue, type VideoSource } from "@/lib/courses";
import { ActivityPing } from "@/components/goals/ActivityPing";
import { LessonQuiz } from "@/components/exams/LessonQuiz";
import { getLessonQuiz } from "@/lib/exams";

// Resolve the lesson before streaming starts so a bad id returns a real 404.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/lessons/[id]">) {
  const lesson = await getLesson((await params).id);
  return { title: lesson?.title ?? "Bài học" };
}

/**
 * Fallback for reading lessons stored as markdown without cues: one English-only
 * block per paragraph, dropping a heading that just repeats the lesson title.
 */
function paragraphsToCues(content: string, title: string): Cue[] {
  return content
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^#+\s*/, "").replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim())
    .filter((p) => p && p.toLowerCase() !== title.toLowerCase())
    .map((en, i) => ({ startMs: i, endMs: i + 1, en }));
}

/** Back to the list the lesson belongs to (Giải trí or the skill), at its level. */
function backLink(lesson: { section: string; skill: LessonSkill; lessonType: string; level: string | null }) {
  const query = lesson.level ? `?level=${lesson.level}` : "";
  if (lesson.section === "ENTERTAINMENT") {
    const story = lesson.lessonType === "STORY";
    return { href: `/entertainment/${story ? "stories" : "movies"}${query}`, label: `Giải trí · ${story ? "Truyện" : "Phim"}` };
  }
  return { href: `/skills/${slugForSkill(lesson.skill)}${query}`, label: `Kỹ năng · ${SKILL_LABEL[lesson.skill]}` };
}

export default async function LessonPage({ params }: PageProps<"/lessons/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/lessons/${encodeURIComponent(id)}`);
  const lesson = await getLesson(id);
  if (!lesson) notFound();

  // Opening a lesson marks it "đã học"; it counts towards goals only after
  // some study time (see creditLessonTime, fed by ActivityPing).
  await recordLessonView(user.id, lesson.id);
  const back = backLink(lesson);

  const isVideo = lesson.lessonType === "VIDEO";
  const isReading = lesson.lessonType === "STORY" || lesson.lessonType === "READING";
  // Listening practice (Kỹ năng · Nghe) plays audio only; films stay under Giải trí.
  const isListening = isVideo && lesson.section === "SKILLS" && lesson.skill === "LISTENING";
  // Listening questions attached to the lesson; subtitles stay hidden (and are
  // not sent) until the learner has submitted them and while retaking.
  const quiz = isListening ? await getLessonQuiz(user.id, lesson.id) : null;
  const subtitlesLocked = !!quiz && (!!quiz.active || !quiz.last);
  let video: VideoSource | null = null;
  let videoError = "";
  if (isVideo) {
    try {
      video = await resolveVideoSource(lesson.media);
    } catch (err) {
      console.error("resolve video source failed", err);
      videoError = isListening ? "Không tải được bài nghe. Vui lòng thử lại sau." : "Không tải được video. Vui lòng thử lại sau.";
    }
  }

  return (
    <main className={`mx-auto w-full px-4 py-8 sm:py-10 ${isListening ? "max-w-4xl" : isVideo ? "max-w-6xl" : isReading ? "max-w-5xl" : "max-w-3xl"}`}>
      <ActivityPing kind={lessonActivity(lesson)} lessonId={lesson.id} />
      <BackLink href={back.href}>{back.label}</BackLink>
      <div className="mt-3 mb-6 flex items-center gap-3">
        <LessonTypeIcon type={lesson.lessonType} size={44} />
        <div className="min-w-0">
          <p className="text-xs text-gray-500">{isListening ? "Bài nghe" : LESSON_TYPE_LABEL[lesson.lessonType]}</p>
          <h1 className="text-2xl font-semibold text-gray-900 sm:text-3xl">{lesson.title}</h1>
        </div>
      </div>

      {isVideo ? (
        video ? (
          <VideoLesson
            source={video}
            cues={subtitlesLocked ? [] : lesson.cues}
            lessonId={lesson.id}
            subtitlesLocked={subtitlesLocked}
            audioOnly={isListening}
          />
        ) : (
          <p role="alert" className="rounded-2xl bg-white p-8 text-center text-gray-600 ring-1 ring-gray-200">
            {videoError || (isListening ? "Bài nghe này chưa có âm thanh." : "Bài học này chưa có video.")}
          </p>
        )
      ) : isReading ? (
        <ReadingLesson
          lessonId={lesson.id}
          cues={lesson.cues.length ? lesson.cues : paragraphsToCues(lesson.content, lesson.title)}
        />
      ) : (
        <article className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-8">
          {lesson.content ? (
            <Markdown>{lesson.content}</Markdown>
          ) : (
            <p className="text-gray-500">Bài học chưa có nội dung.</p>
          )}
        </article>
      )}

      {/* Source credit for listening, and for readings whose text is stored as cues. */}
      {lesson.content && (isListening || (isReading && lesson.cues.length > 0)) && (
        <div className="mt-4 rounded-xl bg-gray-50 px-4 text-sm text-gray-600 ring-1 ring-gray-200">
          <Markdown>{lesson.content}</Markdown>
        </div>
      )}

      {video && quiz && <LessonQuiz quiz={quiz} />}
    </main>
  );
}
