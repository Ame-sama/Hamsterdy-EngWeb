"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { PartTimer } from "@/components/bundles/PartTimer";
import { SpeakingRecorder } from "@/components/speaking/SpeakingRecorder";

/** Speaking part of a full test: timed recorder; continue to the run page once graded. */
export function SpeakingPart({
  topicId,
  attemptId,
  deadline,
  serverNow,
}: {
  topicId: string;
  attemptId: string;
  deadline: string;
  serverNow: string;
}) {
  const router = useRouter();
  const runHref = `/exams/bundles/run/${attemptId}`;
  const [graded, setGraded] = useState(false);
  const onGraded = useCallback(() => setGraded(true), []);
  const onExpire = useCallback(() => {
    if (!graded) router.replace(runHref);
  }, [graded, router, runHref]);

  return (
    <div className="space-y-3">
      {!graded && (
        <div className="flex items-center justify-between rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200">
          <span className="text-sm text-gray-600">Thời gian còn lại</span>
          <PartTimer deadline={deadline} serverNow={serverNow} onExpire={onExpire} />
        </div>
      )}
      <SpeakingRecorder topicId={topicId} bundleAttemptId={attemptId} onGraded={onGraded} />
      {graded && (
        <Link
          href={runHref}
          className="block w-full rounded-xl bg-blue-600 px-4 py-3 text-center font-medium text-white hover:bg-blue-700 sm:w-auto sm:inline-block"
        >
          Xem kết quả bài thi →
        </Link>
      )}
    </div>
  );
}
