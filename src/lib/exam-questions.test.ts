import { describe, expect, it } from "vitest";
import { csvToQuestions, parseCsv, questionsSchema } from "./exam-questions";

const HEADER = "content,optionA,optionB,optionC,optionD,correct,explanation";

describe("parseCsv", () => {
  it("handles quotes, embedded commas/newlines and CRLF with line numbers", () => {
    const rows = parseCsv(`a,b\r\n"x, y","multi\nline"\r\n\r\nlast,"say ""hi"""`);
    expect(rows).toEqual([
      { line: 1, cells: ["a", "b"] },
      { line: 2, cells: ["x, y", "multi\nline"] },
      { line: 5, cells: ["last", 'say "hi"'] },
    ]);
  });
});

describe("csvToQuestions", () => {
  it("imports valid rows and maps A-D to correctIndex", () => {
    const r = csvToQuestions(`${HEADER}\nShe ___ home.,go,goes,going,gone,b,Third person -s\n"Pick, one",1,2,3,4,D,`);
    expect(r.errors).toEqual([]);
    expect(r.total).toBe(2);
    expect(r.questions[0]).toEqual({
      content: "She ___ home.",
      options: ["go", "goes", "going", "gone"],
      correctIndex: 1,
      explanation: "Third person -s",
    });
    expect(r.questions[1]).toMatchObject({ content: "Pick, one", correctIndex: 3 });
    expect(r.questions[1]).not.toHaveProperty("explanation");
  });

  it("reports each bad row with its line number and keeps the good ones", () => {
    const r = csvToQuestions(
      [HEADER, "Ok?,a,b,c,d,A,", "Bad letter,a,b,c,d,E,", ",a,b,c,d,A,", "Missing option,a,,c,d,B,", "Also ok,a,b,c,d,C,"].join("\n")
    );
    expect(r.questions.map((q) => q.content)).toEqual(["Ok?", "Also ok"]);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5]);
    expect(r.errors[0].message).toMatch(/A, B, C hoặc D/);
    expect(r.errors[2].message).toMatch(/optionB/);
  });

  it("rejects a file without the required header", () => {
    const r = csvToQuestions("question,a,b,c,d,answer\nx,1,2,3,4,A");
    expect(r.questions).toEqual([]);
    expect(r.errors[0]).toMatchObject({ line: 1 });
    expect(r.errors[0].message).toMatch(/Thiếu cột/);
  });

  it("accepts header columns in any order and case", () => {
    const r = csvToQuestions("CORRECT,content,optiona,optionb,optionc,optiond,Explanation\nc,Q,a,b,c,d,why");
    expect(r.questions[0]).toMatchObject({ content: "Q", correctIndex: 2, explanation: "why" });
  });
});

describe("questionsSchema", () => {
  it("requires exactly four options and a valid audio link", () => {
    const base = { content: "Q", options: ["a", "b", "c", "d"], correctIndex: 0 };
    expect(questionsSchema.safeParse([base]).success).toBe(true);
    expect(questionsSchema.safeParse([{ ...base, options: ["a", "b", "c"] }]).success).toBe(false);
    expect(questionsSchema.safeParse([{ ...base, audioUrl: "ftp://x" }]).success).toBe(false);
    expect(questionsSchema.safeParse([{ ...base, audioUrl: "https://cdn.example.com/a.mp3" }]).success).toBe(true);
  });
});
