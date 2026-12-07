import { describe, expect, it } from "vitest";
import { buildCuesFromParagraphs, buildCuesFromSrt, CUE_LIMIT, validateCues } from "./lesson-cues";

const srt = (lines: string[]) =>
  lines
    .map((t, i) => `${i + 1}\n00:00:${String(i * 2).padStart(2, "0")},000 --> 00:00:${String(i * 2 + 1).padStart(2, "0")},500\n${t}`)
    .join("\n\n");

describe("buildCuesFromSrt", () => {
  it("pairs EN and VI by line order", () => {
    const r = buildCuesFromSrt(srt(["Hello", "World"]), srt(["Xin chào", "Thế giới"]));
    expect(r.cues).toEqual([
      { startMs: 0, endMs: 1500, en: "Hello", vi: "Xin chào" },
      { startMs: 2000, endMs: 3500, en: "World", vi: "Thế giới" },
    ]);
    expect(r.mismatch).toBe(false);
  });

  it("splits blocks separated by whitespace-only blank lines", () => {
    const text = "1\n00:00:01,000 --> 00:00:02,000\nHello\n \n2\n00:00:03,000 --> 00:00:04,000\nWorld\r\n\t\r\n3\n00:00:05,000 --> 00:00:06,000\nAgain";
    expect(buildCuesFromSrt(text).cues.map((c) => c.en)).toEqual(["Hello", "World", "Again"]);
  });

  it("flags a different number of EN and VI lines", () => {
    const r = buildCuesFromSrt(srt(["A", "B", "C"]), srt(["X", "Y"]));
    expect(r).toMatchObject({ enCount: 3, viCount: 2, mismatch: true });
    expect(r.cues[2]).not.toHaveProperty("vi");
  });

  it("works with English only", () => {
    const r = buildCuesFromSrt(srt(["Only English"]));
    expect(r).toMatchObject({ enCount: 1, viCount: 0, mismatch: false });
  });

  it("handles BOM and CRLF", () => {
    const r = buildCuesFromSrt("﻿" + srt(["Line one"]).replace(/\n/g, "\r\n"));
    expect(r.cues[0].en).toBe("Line one");
  });
});

describe("buildCuesFromParagraphs", () => {
  it("splits on blank lines and pairs translations", () => {
    const r = buildCuesFromParagraphs("First para.\nStill first.\n\n\nSecond para.", "Đoạn một.\n\nĐoạn hai.");
    expect(r.cues.map((c) => c.en)).toEqual(["First para. Still first.", "Second para."]);
    expect(r.cues.map((c) => c.vi)).toEqual(["Đoạn một.", "Đoạn hai."]);
    expect(r.mismatch).toBe(false);
    expect(r.cues[1].startMs).toBe(r.cues[0].endMs);
  });

  it("flags mismatched paragraph counts", () => {
    expect(buildCuesFromParagraphs("A\n\nB", "X").mismatch).toBe(true);
    expect(buildCuesFromParagraphs("A\n\nB").mismatch).toBe(false);
  });
});

describe("validateCues", () => {
  it("rejects empty input and more than the cue limit", () => {
    expect(validateCues([])).toMatch(/không tìm thấy/i);
    const many = Array.from({ length: CUE_LIMIT + 1 }, (_, i) => ({ startMs: i, endMs: i + 1, en: "x" }));
    expect(validateCues(many)).toMatch(/2000/);
    expect(validateCues(many.slice(0, CUE_LIMIT))).toBeNull();
  });
});
