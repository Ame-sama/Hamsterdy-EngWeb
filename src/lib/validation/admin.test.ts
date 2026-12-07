import { describe, expect, it } from "vitest";
import { bundleInputSchema, examMetaSchema, lessonSchema, writingPromptInputSchema } from "@/lib/validation/admin";

const id = (n: number) => String(n).padStart(24, "a");

describe("lessonSchema", () => {
  const base = { title: "Bài 1", lessonType: "VIDEO", order: 1, content: "", section: "ENTERTAINMENT", skill: "LISTENING", level: "A2" };
  it("accepts section, skill and level", () => {
    expect(lessonSchema.safeParse(base).success).toBe(true);
  });
  it("rejects unknown levels and missing taxonomy fields", () => {
    expect(lessonSchema.safeParse({ ...base, level: "Beginner" }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...base, section: undefined }).success).toBe(false);
  });
});

describe("examMetaSchema level", () => {
  const base = { title: "Đề", type: "QUIZ", skill: "GRAMMAR", durationMin: 10 };
  it("allows empty (every level) or a CEFR level", () => {
    expect(examMetaSchema.safeParse(base).success).toBe(true);
    expect(examMetaSchema.safeParse({ ...base, level: "" }).success).toBe(true);
    expect(examMetaSchema.safeParse({ ...base, level: "B2" }).success).toBe(true);
    expect(examMetaSchema.safeParse({ ...base, level: "X9" }).success).toBe(false);
  });
});

describe("writingPromptInputSchema", () => {
  const base = { title: "Email", level: "B1", kind: "EMAIL", prompt: "Write", minWords: 100, maxWords: 150, sampleAnswer: "", rubric: "" };
  it("accepts a valid prompt", () => {
    expect(writingPromptInputSchema.safeParse(base).success).toBe(true);
  });
  it("requires maxWords >= minWords", () => {
    const r = writingPromptInputSchema.safeParse({ ...base, maxWords: 50 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["maxWords"]);
  });
});

describe("bundleInputSchema", () => {
  const base = {
    title: "IELTS",
    type: "IELTS",
    level: "",
    listeningExamId: id(1),
    readingExamId: id(2),
    writingPromptId: id(3),
    writingMin: 40,
    speakingTopicId: id(4),
    speakingMin: 5,
  };
  it("accepts all four parts", () => {
    expect(bundleInputSchema.safeParse(base).success).toBe(true);
  });
  it("rejects a missing part or bad durations", () => {
    expect(bundleInputSchema.safeParse({ ...base, speakingTopicId: "" }).success).toBe(false);
    expect(bundleInputSchema.safeParse({ ...base, writingMin: 2 }).success).toBe(false);
    expect(bundleInputSchema.safeParse({ ...base, type: "TOEIC" }).success).toBe(false);
  });
});
