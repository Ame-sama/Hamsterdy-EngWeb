// Pure helpers shared by the exam API: what a test-taker may see, and grading.
// Kept free of database imports so they can be unit tested.

/**
 * Mongo projection for loading an exam to take: answer keys and explanations
 * are never read from the database before submission.
 */
export const TAKE_PROJECTION = {
  "questions.correctIndex": 0,
  "questions.explanation": 0,
} as const;

export type PublicQuestion = {
  id: string;
  order: number;
  content: string;
  options: string[];
  audioUrl?: string;
};

/**
 * Whitelist the fields a test-taker may see. Even if a caller forgets the
 * projection, correctIndex/explanation can't pass through this mapper.
 */
export function toPublicQuestion(q: {
  _id: unknown;
  order: number;
  content: string;
  options: string[];
  audioUrl?: string | null;
}): PublicQuestion {
  return {
    id: String(q._id),
    order: q.order,
    content: q.content,
    options: [...q.options],
    ...(q.audioUrl ? { audioUrl: q.audioUrl } : {}),
  };
}

export type GradedAnswer = {
  questionId: string;
  chosenIndex: number | null;
  correctIndex: number;
  correct: boolean;
};

/** Grade saved answers; unanswered questions count as wrong. */
export function gradeAnswers(
  questions: { _id: unknown; correctIndex: number }[],
  answers: { questionId: unknown; chosenIndex: number }[]
): { correct: number; total: number; answered: number; details: GradedAnswer[] } {
  const chosen = new Map(answers.map((a) => [String(a.questionId), a.chosenIndex]));
  const details = questions.map((q) => {
    const id = String(q._id);
    const c = chosen.has(id) ? chosen.get(id)! : null;
    return { questionId: id, chosenIndex: c, correctIndex: q.correctIndex, correct: c === q.correctIndex };
  });
  return {
    correct: details.filter((d) => d.correct).length,
    total: questions.length,
    answered: details.filter((d) => d.chosenIndex !== null).length,
    details,
  };
}
