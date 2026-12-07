// Thin wrapper over ts-fsrs: maps our grades to FSRS ratings and converts
// between the Card document's fsrs fields and ts-fsrs's Card shape.
// The scheduling algorithm itself comes entirely from ts-fsrs.
import { fsrs, generatorParameters, Rating, State, StrategyMode, type Card as FsrsCard, type Grade as FsrsGrade } from "ts-fsrs";

export type Grade = "AGAIN" | "HARD" | "GOOD" | "EASY";
export type CardStatus = "NEW" | "LEARNING" | "MASTERED";

export const GRADES: readonly Grade[] = ["AGAIN", "HARD", "GOOD", "EASY"];

export const GRADE_LABEL: Record<Grade, string> = {
  AGAIN: "Học lại",
  HARD: "Khó",
  GOOD: "Tốt",
  EASY: "Dễ",
};

/** Target probability of recalling a card when it falls due. Fixed: not user-configurable. */
export const REQUEST_RETENTION = 0.9;
/** New cards introduced per learner per (Vietnam) day, across all decks. */
export const NEW_PER_DAY = 10;
/** Cards served per session load; "Ôn tiếp" loads more. */
export const REVIEWS_PER_SESSION = 50;
/** Learning cards due within this window are shown now (and re-queued in the session). */
export const LEARN_AHEAD_MS = 20 * 60 * 1000;

const RATING: Record<Grade, FsrsGrade> = {
  AGAIN: Rating.Again,
  HARD: Rating.Hard,
  GOOD: Rating.Good,
  EASY: Rating.Easy,
};

/** A card counts as mastered once FSRS stability reaches this many days. */
export const MASTERED_STABILITY_DAYS = 21;

/** FSRS fields as stored on the Card document. */
export type StoredFsrs = {
  due: Date;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview?: Date | null;
  elapsedDays?: number;
  scheduledDays?: number;
  learningSteps?: number;
};

// One scheduler for reviews and interval previews so the button labels match the real result.
// The fuzz seed comes from the card itself (not the review time, the library
// default), so the interval previewed on a button equals the one applied a few
// seconds later, while different cards still spread over neighbouring days.
const scheduler = fsrs(generatorParameters({ request_retention: REQUEST_RETENTION, enable_fuzz: true })).useStrategy(
  StrategyMode.SEED,
  function () {
    const c = this.current;
    return `${new Date(c.due).getTime()}_${c.reps}_${c.difficulty * c.stability}`;
  }
);

/** Effective retention target of the shared scheduler (for tests). */
export const schedulerRetention = () => scheduler.parameters.request_retention;

function toFsrsCard(s: StoredFsrs): FsrsCard {
  return {
    due: new Date(s.due),
    stability: s.stability ?? 0,
    difficulty: s.difficulty ?? 0,
    elapsed_days: s.elapsedDays ?? 0,
    scheduled_days: s.scheduledDays ?? 0,
    learning_steps: s.learningSteps ?? 0,
    reps: s.reps ?? 0,
    lapses: s.lapses ?? 0,
    state: (s.state ?? State.New) as State,
    last_review: s.lastReview ? new Date(s.lastReview) : undefined,
  };
}

function fromFsrsCard(c: FsrsCard): StoredFsrs {
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    lastReview: c.last_review ?? null,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps,
  };
}

export function statusFor(s: StoredFsrs): CardStatus {
  if (!s.reps) return "NEW";
  return s.stability >= MASTERED_STABILITY_DAYS ? "MASTERED" : "LEARNING";
}

/** "10 phút", "5 giờ", "3 ngày", "2 tháng", "1,5 năm" from now until `due`. */
export function intervalLabel(due: Date, now: Date = new Date()): string {
  const min = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60_000));
  if (min < 60) return `${min} phút`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(min / 1440);
  if (days < 30) return `${days} ngày`;
  if (days < 365) return `${Math.round(days / 30)} tháng`;
  return `${(Math.round((days / 365) * 10) / 10).toString().replace(".", ",")} năm`;
}

export type Preview = { due: string; label: string };

/** Next due date for each grade, without recording anything. */
export function previewIntervals(card: StoredFsrs, now: Date = new Date()): Record<Grade, Preview> {
  const preview = scheduler.repeat(toFsrsCard(card), now);
  const out = {} as Record<Grade, Preview>;
  for (const g of GRADES) {
    const due = preview[RATING[g]].card.due;
    out[g] = { due: due.toISOString(), label: intervalLabel(due, now) };
  }
  return out;
}

/** Apply a review and return the new fsrs fields and status. */
export function reviewCard(
  card: StoredFsrs,
  grade: Grade,
  now: Date = new Date()
): { fsrs: StoredFsrs; status: CardStatus } {
  const next = fromFsrsCard(scheduler.next(toFsrsCard(card), now, RATING[grade]).card);
  return { fsrs: next, status: statusFor(next) };
}

export const reviewAgain = (card: StoredFsrs, now?: Date) => reviewCard(card, "AGAIN", now);
export const reviewHard = (card: StoredFsrs, now?: Date) => reviewCard(card, "HARD", now);
export const reviewGood = (card: StoredFsrs, now?: Date) => reviewCard(card, "GOOD", now);
export const reviewEasy = (card: StoredFsrs, now?: Date) => reviewCard(card, "EASY", now);
