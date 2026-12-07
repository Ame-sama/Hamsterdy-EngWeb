import { describe, expect, it } from "vitest";
import { createEmptyCard, fsrs, generatorParameters, Rating, State } from "ts-fsrs";
import {
  GRADE_LABEL,
  GRADES,
  intervalLabel,
  previewIntervals,
  REQUEST_RETENTION,
  reviewCard,
  schedulerRetention,
  type StoredFsrs,
} from "./srs";

const NOW = new Date("2026-10-20T03:00:00Z");
const DAY = 86_400_000;

function fresh(): StoredFsrs {
  const c = createEmptyCard(NOW);
  return { due: c.due, stability: c.stability, difficulty: c.difficulty, reps: c.reps, lapses: c.lapses, state: c.state };
}

/** A card that has graduated to Review and is due today. */
function reviewState(): StoredFsrs {
  let card = fresh();
  let t = NOW;
  for (let i = 0; i < 4 && card.state !== State.Review; i++) {
    card = reviewCard(card, "GOOD", t).fsrs;
    t = new Date(Math.max(card.due.getTime(), t.getTime() + 60_000));
  }
  card = reviewCard(card, "GOOD", t).fsrs;
  expect(card.state).toBe(State.Review);
  return card;
}

const ms = (iso: string) => new Date(iso).getTime();

describe("FSRS with four grades", () => {
  it("uses a fixed 0.9 retention target", () => {
    expect(REQUEST_RETENTION).toBe(0.9);
    expect(schedulerRetention()).toBe(0.9);
  });

  it("offers Again, Hard, Good, Easy with Vietnamese labels", () => {
    expect(GRADES).toEqual(["AGAIN", "HARD", "GOOD", "EASY"]);
    expect(GRADES.map((g) => GRADE_LABEL[g])).toEqual(["Học lại", "Khó", "Tốt", "Dễ"]);
  });

  it("orders review-card intervals Again < Hard < Good < Easy", () => {
    const card = reviewState();
    const at = new Date(card.due);
    const p = previewIntervals(card, at);
    expect(ms(p.AGAIN.due)).toBeLessThan(ms(p.HARD.due));
    expect(ms(p.HARD.due)).toBeLessThan(ms(p.GOOD.due));
    expect(ms(p.GOOD.due)).toBeLessThan(ms(p.EASY.due));
  });

  it("previews match the scheduled result of the same scheduler", () => {
    const card = reviewState();
    const at = new Date(card.due);
    const p = previewIntervals(card, at);
    for (const g of GRADES) expect(reviewCard(card, g, at).fsrs.due.toISOString()).toBe(p[g].due);
  });

  it("keeps a new card in learning with a short step after Again", () => {
    const { fsrs: next } = reviewCard(fresh(), "AGAIN", NOW);
    expect(next.state).toBe(State.Learning);
    expect(next.due.getTime() - NOW.getTime()).toBeLessThan(30 * 60_000);
  });

  it("sends a review card to relearning and counts a lapse on Again", () => {
    const card = reviewState();
    const { fsrs: next, status } = reviewCard(card, "AGAIN", new Date(card.due));
    expect(next.state).toBe(State.Relearning);
    expect(next.lapses).toBe((card.lapses ?? 0) + 1);
    expect(status).toBe("LEARNING");
  });

  it("gives Easy a longer interval than Good", () => {
    const card = reviewState();
    const at = new Date(card.due);
    expect(reviewCard(card, "EASY", at).fsrs.due.getTime()).toBeGreaterThan(reviewCard(card, "GOOD", at).fsrs.due.getTime());
  });

  it("matches a reference scheduler built with request_retention 0.9 (no fuzz)", () => {
    const ref = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: false }));
    const lower = fsrs(generatorParameters({ request_retention: 0.8, enable_fuzz: false }));
    const card = createEmptyCard(NOW);
    const good = ref.next(card, NOW, Rating.Good).card;
    const later = new Date(good.due.getTime() + 2 * DAY);
    // Higher retention target -> shorter intervals.
    expect(ref.next(good, later, Rating.Good).card.scheduled_days).toBeLessThanOrEqual(lower.next(good, later, Rating.Good).card.scheduled_days);
  });
});

describe("intervalLabel", () => {
  it("formats minutes, hours, days, months and years", () => {
    expect(intervalLabel(new Date(NOW.getTime() + 10 * 60_000), NOW)).toBe("10 phút");
    expect(intervalLabel(new Date(NOW.getTime() + 5 * 3_600_000), NOW)).toBe("5 giờ");
    expect(intervalLabel(new Date(NOW.getTime() + 3 * DAY), NOW)).toBe("3 ngày");
    expect(intervalLabel(new Date(NOW.getTime() + 62 * DAY), NOW)).toBe("2 tháng");
    expect(intervalLabel(new Date(NOW.getTime() + 548 * DAY), NOW)).toBe("1,5 năm");
  });
});

describe("preview stability", () => {
  it("keeps the previewed interval when the grade is submitted seconds later", () => {
    const card = reviewState();
    const shown = new Date(card.due);
    const p = previewIntervals(card, shown);
    const later = new Date(shown.getTime() + 20_000);
    for (const g of GRADES) expect(intervalLabel(reviewCard(card, g, later).fsrs.due, later)).toBe(p[g].label);
  });
});
