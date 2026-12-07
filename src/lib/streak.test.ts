import { describe, expect, it } from "vitest";
import { addDays, currentStreak, daysBetween, nextStreak, vnDate } from "./streak";

describe("vnDate", () => {
  it("uses the Asia/Ho_Chi_Minh calendar day (UTC+7)", () => {
    expect(vnDate(new Date("2026-10-17T16:59:59Z"))).toBe("2026-10-17");
    expect(vnDate(new Date("2026-10-17T17:00:00Z"))).toBe("2026-10-18");
    expect(vnDate(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
  });
});

describe("day helpers", () => {
  it("counts days across month and year boundaries", () => {
    expect(daysBetween("2026-10-17", "2026-10-18")).toBe(1);
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-10-17", "2026-10-17")).toBe(0);
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("nextStreak", () => {
  it("increments when the last activity was yesterday", () => {
    expect(nextStreak("2026-10-16", 4, "2026-10-17")).toBe(5);
  });

  it("keeps the streak for repeat activity the same day", () => {
    expect(nextStreak("2026-10-17", 5, "2026-10-17")).toBe(5);
  });

  it("restarts at 1 after a missed day or with no history", () => {
    expect(nextStreak("2026-10-15", 9, "2026-10-17")).toBe(1);
    expect(nextStreak(undefined, 0, "2026-10-17")).toBe(1);
    expect(nextStreak(null, 3, "2026-10-17")).toBe(1);
  });

  it("increments across a month boundary", () => {
    expect(nextStreak("2026-09-30", 2, "2026-10-01")).toBe(3);
  });
});

describe("currentStreak", () => {
  it("shows the streak while it can still be continued", () => {
    expect(currentStreak("2026-10-17", 5, "2026-10-17")).toBe(5);
    expect(currentStreak("2026-10-16", 5, "2026-10-17")).toBe(5);
  });

  it("shows 0 once a whole day was missed", () => {
    expect(currentStreak("2026-10-15", 5, "2026-10-17")).toBe(0);
    expect(currentStreak(undefined, 0, "2026-10-17")).toBe(0);
  });
});
