import { describe, expect, it } from "vitest";
import { countWords, finalizeWritingFeedback, minAcceptedWords, writingAiSchema } from "./writing-shared";

describe("countWords", () => {
  it("counts words, contractions and hyphenated words once", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  Hello,   world!  ")).toBe(2);
    expect(countWords("I don't think it's a well-known fact.")).toBe(7);
    expect(countWords("It costs 25 dollars.\nThanks!")).toBe(5);
    expect(countWords("Café crème")).toBe(2);
  });
});

describe("minAcceptedWords", () => {
  it("is half the target but at least 20", () => {
    expect(minAcceptedWords(200)).toBe(100);
    expect(minAcceptedWords(60)).toBe(30);
    expect(minAcceptedWords(30)).toBe(20);
  });
});

describe("writingAiSchema + finalizeWritingFeedback", () => {
  const ai = {
    task: 6.2,
    coherence: 7,
    vocabulary: 6,
    grammar: 12, // out of range -> clamped to 9
    comments: ["Bài viết rõ ý."],
    corrections: [{ original: "He go", corrected: "He goes", explanation: "Chia động từ ngôi thứ ba." }],
    vocabularyUpgrades: [{ original: "good", suggestion: "excellent", meaningVi: "xuất sắc" }],
  };

  it("snaps bands to halves and clamps them", () => {
    const parsed = writingAiSchema.parse(ai);
    expect([parsed.task, parsed.coherence, parsed.vocabulary, parsed.grammar]).toEqual([6, 7, 6, 9]);
  });

  it("rounds the overall band IELTS-style and derives a percentage", () => {
    const f = finalizeWritingFeedback(writingAiSchema.parse(ai), 140);
    expect(f.overall).toBe(7); // (6+7+6+9)/4 = 7
    expect(f.percent).toBe(77.8);
    expect(f.wordCount).toBe(140);
  });

  it("rejects responses missing required parts", () => {
    expect(writingAiSchema.safeParse({ ...ai, comments: [] }).success).toBe(false);
    expect(writingAiSchema.safeParse({ task: 5 }).success).toBe(false);
  });
});
