import { describe, expect, it } from "vitest";
import { lemmatize, normalizeWord } from "@/lib/lemma";
import {
  aiWordSchema,
  flatFromSenses,
  highlightParts,
  isComplete,
  normalizeIpa,
  posAbbr,
  shouldResetOnReport,
  WORD_SCHEMA_VERSION,
  type WordSense,
} from "@/lib/word-entry";

const sense = (over: Partial<WordSense> = {}): WordSense => ({
  pos: "noun",
  meaningVi: "mưa rào",
  definitionEn: "a short period of rain",
  examples: [
    { en: "There was a shower this morning.", vi: "Có một trận mưa rào sáng nay." },
    { en: "I take a shower every day.", vi: "Tôi tắm vòi sen mỗi ngày." },
  ],
  ...over,
});

describe("aiWordSchema", () => {
  it("accepts a full entry", () => {
    const r = aiWordSchema.safeParse({ isWord: true, lemma: "shower", ipa: "/ˈʃaʊər/", senses: [sense()] });
    expect(r.success).toBe(true);
  });
  it("accepts a non-word", () => {
    expect(aiWordSchema.safeParse({ isWord: false }).success).toBe(true);
  });
  it("requires exactly two examples and an IPA", () => {
    expect(aiWordSchema.safeParse({ isWord: true, lemma: "shower", ipa: "/ˈʃaʊər/", senses: [sense({ examples: [sense().examples[0]] })] }).success).toBe(false);
    expect(aiWordSchema.safeParse({ isWord: true, lemma: "shower", ipa: "", senses: [sense()] }).success).toBe(false);
    expect(aiWordSchema.safeParse({ isWord: true, lemma: "shower", ipa: "/x/", senses: [] }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("normalises IPA to slashes", () => {
    expect(normalizeIpa("ˈʃaʊər")).toBe("/ˈʃaʊər/");
    expect(normalizeIpa("[ˈʃaʊər]")).toBe("/ˈʃaʊər/");
    expect(normalizeIpa("/ˈʃaʊər/")).toBe("/ˈʃaʊər/");
  });

  it("mirrors the first sense into the flat fields", () => {
    expect(flatFromSenses([sense(), sense({ pos: "verb", meaningVi: "tắm" })])).toEqual({
      pos: "noun",
      meaningVi: "mưa rào",
      definitionEn: "a short period of rain",
      example: "There was a shower this morning.",
    });
  });

  it("knows when an entry must be regenerated", () => {
    expect(isComplete({ senses: [sense()], schemaVersion: WORD_SCHEMA_VERSION })).toBe(true);
    expect(isComplete({ senses: [sense()], schemaVersion: 1 })).toBe(false);
    expect(isComplete({ senses: [], schemaVersion: WORD_SCHEMA_VERSION })).toBe(false);
    expect(isComplete({})).toBe(false);
    expect(isComplete(null)).toBe(false);
  });

  it("resets unverified AI entries after 3 reports only", () => {
    expect(shouldResetOnReport({ source: "AI", verified: false, reportedCount: 3 })).toBe(true);
    expect(shouldResetOnReport({ source: "AI", verified: false, reportedCount: 2 })).toBe(false);
    expect(shouldResetOnReport({ source: "AI", verified: true, reportedCount: 9 })).toBe(false);
    expect(shouldResetOnReport({ source: "DICT", verified: false, reportedCount: 9 })).toBe(false);
  });

  it("abbreviates parts of speech", () => {
    expect(posAbbr("noun")).toBe("n.");
    expect(posAbbr("Verb")).toBe("v.");
    expect(posAbbr("abbreviation")).toBe("abbreviation");
  });

  it("highlights inflected forms in examples", () => {
    const parts = highlightParts("He showered the flowers. Showers are cold.", ["shower"]);
    expect(parts.filter(([, hit]) => hit).map(([t]) => t)).toEqual(["showered", "Showers"]);
    expect(parts.map(([t]) => t).join("")).toBe("He showered the flowers. Showers are cold.");
  });

  it("normalises clicked forms to a lemma", () => {
    expect(normalizeWord("Showers,")).toBe("showers");
    expect(lemmatize("showers")).toBe("shower");
  });
});
