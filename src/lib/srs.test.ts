import { describe, expect, it } from "vitest";
import { createEmptyCard } from "ts-fsrs";
import { MASTERED_STABILITY_DAYS, reviewCard, statusFor, type StoredFsrs } from "./srs";

const NOW = new Date("2026-10-17T03:00:00Z");

function newCard(): StoredFsrs {
  const c = createEmptyCard(NOW);
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
  };
}

describe("reviewCard", () => {
  it("schedules a new card further out for GOOD than for AGAIN", () => {
    const good = reviewCard(newCard(), "GOOD", NOW);
    const again = reviewCard(newCard(), "AGAIN", NOW);
    expect(good.fsrs.due.getTime()).toBeGreaterThan(again.fsrs.due.getTime());
    expect(good.fsrs.due.getTime()).toBeGreaterThan(NOW.getTime());
  });

  it("moves NEW to LEARNING after the first review", () => {
    expect(statusFor(newCard())).toBe("NEW");
    expect(reviewCard(newCard(), "GOOD", NOW).status).toBe("LEARNING");
    expect(reviewCard(newCard(), "AGAIN", NOW).status).toBe("LEARNING");
  });

  it("marks a card MASTERED once stability reaches the threshold", () => {
    let card = newCard();
    let status = statusFor(card);
    for (let i = 0; i < 10 && status !== "MASTERED"; i++) {
      // Review exactly when due, always answering GOOD.
      ({ fsrs: card, status } = reviewCard(card, "GOOD", new Date(card.due)));
    }
    expect(status).toBe("MASTERED");
    expect(card.stability).toBeGreaterThanOrEqual(MASTERED_STABILITY_DAYS);
  });

  it("keeps learning steps between reviews", () => {
    const first = reviewCard(newCard(), "GOOD", NOW);
    expect(first.fsrs.learningSteps).toBe(1);
    const second = reviewCard(first.fsrs, "GOOD", new Date(first.fsrs.due));
    expect(second.fsrs.reps).toBe(2);
    expect(second.fsrs.due.getTime()).toBeGreaterThan(first.fsrs.due.getTime());
  });
});
