import { describe, expect, it } from "vitest";
import { gradeAnswers, TAKE_PROJECTION, toPublicQuestion } from "./exam-public";

const fullQuestion = {
  _id: "6ad360dd86b157fae09d4600",
  order: 1,
  content: "She ___ to school every day.",
  options: ["go", "goes", "going", "gone"],
  correctIndex: 1,
  explanation: "Third person singular takes -es.",
  audioUrl: "https://example.com/q1.mp3",
};

describe("exam questions before submission", () => {
  it("projection excludes the answer key and explanation", () => {
    expect(TAKE_PROJECTION).toMatchObject({ "questions.correctIndex": 0, "questions.explanation": 0 });
  });

  it("public question never contains correctIndex or explanation", () => {
    const pub = toPublicQuestion(fullQuestion);
    expect(Object.keys(pub).sort()).toEqual(["audioUrl", "content", "id", "options", "order"]);
    const json = JSON.stringify(pub);
    expect(json).not.toContain("correctIndex");
    expect(json).not.toContain("explanation");
    expect(json).not.toContain(fullQuestion.explanation);
  });

  it("omits audioUrl when the question has none", () => {
    const pub = toPublicQuestion({ ...fullQuestion, audioUrl: undefined });
    expect(pub).not.toHaveProperty("audioUrl");
  });
});

describe("gradeAnswers", () => {
  const questions = [
    { _id: "a", correctIndex: 0 },
    { _id: "b", correctIndex: 1 },
    { _id: "c", correctIndex: 2 },
  ];

  it("counts correct answers and treats blanks as wrong", () => {
    const r = gradeAnswers(questions, [
      { questionId: "a", chosenIndex: 0 },
      { questionId: "b", chosenIndex: 3 },
    ]);
    expect(r).toMatchObject({ correct: 1, total: 3, answered: 2 });
    expect(r.details[2]).toEqual({ questionId: "c", chosenIndex: null, correctIndex: 2, correct: false });
  });

  it("ignores answers for questions not in the exam", () => {
    const r = gradeAnswers(questions, [{ questionId: "zzz", chosenIndex: 0 }]);
    expect(r).toMatchObject({ correct: 0, answered: 0 });
  });
});
