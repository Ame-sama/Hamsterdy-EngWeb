import { describe, expect, it } from "vitest";
import { percentToBand, roundOverallBand, summarizeBundle } from "./bundle-scoring";

describe("roundOverallBand (IELTS rule)", () => {
  it("rounds .25 up to .5 and .75 up to the next band", () => {
    expect(roundOverallBand(6.125)).toBe(6);
    expect(roundOverallBand(6.25)).toBe(6.5);
    expect(roundOverallBand(6.5)).toBe(6.5);
    expect(roundOverallBand(6.625)).toBe(6.5);
    expect(roundOverallBand(6.75)).toBe(7);
    expect(roundOverallBand(6.875)).toBe(7);
    expect(roundOverallBand(0)).toBe(0);
    expect(roundOverallBand(9)).toBe(9);
  });
});

describe("percentToBand", () => {
  it("maps 0–100 to 0–9 in half bands and clamps", () => {
    expect(percentToBand(0)).toBe(0);
    expect(percentToBand(100)).toBe(9);
    expect(percentToBand(50)).toBe(4.5);
    expect(percentToBand(72)).toBe(6.5);
    expect(percentToBand(140)).toBe(9);
  });
});

describe("summarizeBundle", () => {
  it("averages bands for IELTS and prefers part bands over percent", () => {
    const s = summarizeBundle("IELTS", [
      { skill: "LISTENING", percent: 80, band: 7 },
      { skill: "READING", percent: 70, band: 6.5 },
      { skill: "WRITING", percent: 66.7, band: 6 },
      { skill: "SPEAKING", percent: 72 }, // band from percent: 6.5
    ]);
    expect(s.parts.map((p) => p.band)).toEqual([7, 6.5, 6, 6.5]);
    expect(s.overallBand).toBe(6.5); // avg 6.5
    expect(s.overallPercent).toBe(72.2);
  });

  it("counts missing parts as zero", () => {
    const s = summarizeBundle("IELTS", [
      { skill: "LISTENING", percent: 100, band: 9 },
      { skill: "READING", percent: null },
    ]);
    expect(s.parts.filter((p) => p.completed).map((p) => p.skill)).toEqual(["LISTENING"]);
    expect(s.overallBand).toBe(2.5); // 9/4 = 2.25 -> 2.5
    expect(s.overallPercent).toBe(25);
  });

  it("gives QUIZ bundles a percentage only", () => {
    const s = summarizeBundle("QUIZ", [
      { skill: "LISTENING", percent: 50 },
      { skill: "READING", percent: 100 },
      { skill: "WRITING", percent: 0 },
      { skill: "SPEAKING", percent: 50 },
    ]);
    expect(s.overallBand).toBeNull();
    expect(s.parts.every((p) => p.band === null)).toBe(true);
    expect(s.overallPercent).toBe(50);
  });
});
