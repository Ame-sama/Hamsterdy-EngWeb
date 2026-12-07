import { describe, expect, it } from "vitest";
import { defaultSection, defaultSkill, isLevel, normalizeLevel, SKILL_SLUGS, slugForSkill } from "./taxonomy";

describe("defaultSection / defaultSkill", () => {
  it("puts films and stories in Giải trí, the rest in Kỹ năng", () => {
    expect(defaultSection("VIDEO")).toBe("ENTERTAINMENT");
    expect(defaultSection("STORY")).toBe("ENTERTAINMENT");
    expect(defaultSection("READING")).toBe("SKILLS");
    expect(defaultSection("GRAMMAR")).toBe("SKILLS");
  });

  it("maps lesson types to the skill they train", () => {
    expect(defaultSkill("VIDEO")).toBe("LISTENING");
    expect(defaultSkill("STORY")).toBe("READING");
    expect(defaultSkill("READING")).toBe("READING");
    expect(defaultSkill("GRAMMAR")).toBe("GRAMMAR");
  });
});

describe("normalizeLevel", () => {
  it("accepts CEFR levels in any case and with extra text", () => {
    expect(normalizeLevel("b1")).toBe("B1");
    expect(normalizeLevel(" C2 ")).toBe("C2");
    expect(normalizeLevel("A2 - Elementary")).toBe("A2");
  });

  it("rejects anything else", () => {
    expect(normalizeLevel("Beginner")).toBeNull();
    expect(normalizeLevel("D1")).toBeNull();
    expect(normalizeLevel("A3")).toBeNull();
    expect(normalizeLevel(undefined)).toBeNull();
    expect(isLevel("B2")).toBe(true);
    expect(isLevel("b2")).toBe(false);
  });
});

describe("skill slugs", () => {
  it("round-trips every skill", () => {
    for (const [slug, skill] of Object.entries(SKILL_SLUGS)) expect(slugForSkill(skill)).toBe(slug);
  });
});
