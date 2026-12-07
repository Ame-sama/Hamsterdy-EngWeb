import { describe, expect, it } from "vitest";
import config from "../config/scoring.json";
import { ieltsBand, lookup, scaleRaw, scoreExam, toeicSectionScore, type ScoringConfig } from "./scoring";

describe("lookup", () => {
  it("uses the highest row whose minimum is <= raw", () => {
    const table = [[10, 3], [5, 2], [0, 1]];
    expect(lookup(table, 0)).toBe(1);
    expect(lookup(table, 4)).toBe(1);
    expect(lookup(table, 5)).toBe(2);
    expect(lookup(table, 9)).toBe(2);
    expect(lookup(table, 50)).toBe(3);
  });
});

describe("IELTS band", () => {
  it("maps raw /40 scores per the table", () => {
    expect(ieltsBand(40, 40, "READING")).toBe(9);
    expect(ieltsBand(30, 40, "READING")).toBe(7);
    expect(ieltsBand(29, 40, "READING")).toBe(6.5);
    expect(ieltsBand(30, 40, "LISTENING")).toBe(7);
    expect(ieltsBand(32, 40, "LISTENING")).toBe(7.5);
    expect(ieltsBand(32, 40, "READING")).toBe(7);
    expect(ieltsBand(0, 40, "READING")).toBe(0);
  });

  it("scales shorter tests to /40 before converting", () => {
    expect(scaleRaw(10, 10, 40)).toBe(40);
    expect(scaleRaw(7, 10, 40)).toBe(28);
    expect(ieltsBand(7, 10, "READING")).toBe(6.5); // 28/40
  });

  it("only produces bands from 0 to 9 in 0.5 steps", () => {
    for (const skill of ["READING", "LISTENING"] as const) {
      for (let c = 0; c <= 40; c++) {
        const band = ieltsBand(c, 40, skill);
        expect(band).toBeGreaterThanOrEqual(0);
        expect(band).toBeLessThanOrEqual(9);
        expect((band * 2) % 1).toBe(0);
      }
    }
  });

  it("never decreases as more answers are correct", () => {
    let prev = -1;
    for (let c = 0; c <= 40; c++) {
      const band = ieltsBand(c, 40, "LISTENING");
      expect(band).toBeGreaterThanOrEqual(prev);
      prev = band;
    }
  });
});

describe("TOEIC section score", () => {
  it("uses the table rather than a linear formula", () => {
    expect(toeicSectionScore(100, 100, "LISTENING")).toBe(495);
    expect(toeicSectionScore(50, 100, "LISTENING")).toBe(260);
    expect(toeicSectionScore(50, 100, "READING")).toBe(230);
    // Linear 5 + 4.9 * correct would give 250 at 50 correct.
    expect(toeicSectionScore(50, 100, "LISTENING")).not.toBe(250);
    expect(toeicSectionScore(0, 100, "READING")).toBe(5);
  });

  it("stays within 5–495 and is non-decreasing", () => {
    for (const skill of ["READING", "LISTENING"] as const) {
      let prev = 0;
      for (let c = 0; c <= 100; c++) {
        const s = toeicSectionScore(c, 100, skill);
        expect(s).toBeGreaterThanOrEqual(5);
        expect(s).toBeLessThanOrEqual(495);
        expect(s).toBeGreaterThanOrEqual(prev);
        prev = s;
      }
    }
  });
});

describe("scoreExam", () => {
  it("gives QUIZ a percentage only", () => {
    const r = scoreExam({ type: "QUIZ", skill: "GRAMMAR", correct: 7, total: 10 });
    expect(r.percent).toBe(70);
    expect(r.estimated).toBeUndefined();
  });

  it("adds an estimated band for IELTS and section score for TOEIC", () => {
    expect(scoreExam({ type: "IELTS", skill: "READING", correct: 10, total: 10 }).estimated).toEqual({
      value: 9,
      scale: "IELTS_BAND",
      max: 9,
    });
    expect(scoreExam({ type: "TOEIC", skill: "LISTENING", correct: 5, total: 10 }).estimated?.value).toBe(260);
  });

  it("handles empty exams and clamps out-of-range input", () => {
    expect(scoreExam({ type: "IELTS", skill: "READING", correct: 0, total: 0 }).percent).toBe(0);
    expect(scoreExam({ type: "QUIZ", skill: "GRAMMAR", correct: 12, total: 10 }).percent).toBe(100);
    expect(scoreExam({ type: "QUIZ", skill: "GRAMMAR", correct: 1, total: 3 }).percent).toBe(33.3);
  });

  it("keeps the estimate note in the config", () => {
    expect(config._note).toMatch(/ESTIMATED/);
  });
});

describe("default scoring config", () => {
  it("passes the same validation the admin editor uses", async () => {
    const { scoringConfigSchema } = await import("./validation/scoring");
    const { DEFAULT_SCORING } = await import("./scoring");
    const r = scoringConfigSchema.safeParse(DEFAULT_SCORING);
    expect(r.success, r.success ? "" : r.error.issues[0].message).toBe(true);
  });

  it("rejects a table whose score drops as correct answers increase", async () => {
    const { scoringConfigSchema } = await import("./validation/scoring");
    const { DEFAULT_SCORING } = await import("./scoring");
    const broken = structuredClone(DEFAULT_SCORING);
    broken.ielts.reading = [[0, 0], [10, 5], [20, 4]];
    expect(scoringConfigSchema.safeParse(broken).success).toBe(false);
  });

  it("uses a custom config when one is passed in", () => {
    const custom = structuredClone(config) as unknown as ScoringConfig;
    custom.ielts.reading = [[0, 0], [20, 5], [40, 9]];
    expect(scoreExam({ type: "IELTS", skill: "READING", correct: 5, total: 10 }, custom).estimated?.value).toBe(5);
  });
});
