import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const CARD_STATUSES = ["NEW", "LEARNING", "MASTERED"] as const;

// Copy of dictionary fields at the time the card was created.
const snapshotSchema = new Schema(
  {
    ipa: { type: String },
    pos: { type: String },
    meaningVi: { type: String },
    // First example sentence and English definition of the entry's first sense.
    example: { type: String },
    definitionEn: { type: String },
    audioUrl: { type: String },
  },
  { _id: false }
);

// Mirrors ts-fsrs Card scheduling fields; state is the ts-fsrs State enum (0-3).
const fsrsSchema = new Schema(
  {
    due: { type: Date, required: true, default: () => new Date() },
    stability: { type: Number, default: 0 },
    difficulty: { type: Number, default: 0 },
    reps: { type: Number, default: 0 },
    lapses: { type: Number, default: 0 },
    state: { type: Number, default: 0, min: 0, max: 3 },
    lastReview: { type: Date },
    elapsedDays: { type: Number, default: 0 },
    scheduledDays: { type: Number, default: 0 },
    // Position in the learning/relearning steps; needed to resume short-term scheduling.
    learningSteps: { type: Number, default: 0 },
  },
  { _id: false }
);

const cardSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true },
    headword: { type: String, required: true, lowercase: true, trim: true },
    snapshot: { type: snapshotSchema, default: () => ({}) },
    contextSentence: { type: String },
    sourceLessonId: { type: Schema.Types.ObjectId, ref: "Lesson" },
    fsrs: { type: fsrsSchema, default: () => ({}) },
    status: { type: String, enum: CARD_STATUSES, default: "NEW" },
  },
  { timestamps: true }
);

cardSchema.index({ userId: 1, deckId: 1, headword: 1 }, { unique: true });
cardSchema.index({ userId: 1, deckId: 1, "fsrs.due": 1 });

export type ICard = InferSchemaType<typeof cardSchema>;

export const Card: Model<ICard> =
  (models.Card as Model<ICard>) || model<ICard>("Card", cardSchema);
