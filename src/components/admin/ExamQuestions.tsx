"use client";

import { useState } from "react";
import { CsvImport } from "@/components/admin/CsvImport";
import { QuestionEditor, type EditableQuestion } from "@/components/admin/QuestionEditor";

/** CSV import and question editor, sharing whether the editor has unsaved changes. */
export function ExamQuestions({
  examId,
  questions,
  submissionCount,
}: {
  examId: string;
  questions: EditableQuestion[];
  submissionCount: number;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <CsvImport examId={examId} hasUnsavedEdits={editing} />

      {/* Remount the editor when the saved questions change (e.g. after a CSV import). */}
      <QuestionEditor
        key={questions.map((q) => q.id).join(",")}
        examId={examId}
        initial={questions}
        submissionCount={submissionCount}
        onDirtyChange={setEditing}
      />
    </>
  );
}
