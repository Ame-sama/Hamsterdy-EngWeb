import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const GRADES = ["AGAIN", "HARD", "GOOD", "EASY"] as const;

// Card scheduling fields exactly as stored before the review (used to undo it).
const fsrsSnapshotSchema = new Schema(
  {
    due: { type: Date, required: true },
    stability: { type: Number, default: 0 },
    difficulty: { type: Number, default: 0 },
    reps: { type: Number, default: 0 },
    lapses: { type: Number, default: 0 },
    state: { type: Number, default: 0 },
    lastReview: { type: Date },
    elapsedDays: { type: Number, default: 0 },
    scheduledDays: { type: Number, default: 0 },
    learningSteps: { type: Number, default: 0 },
  },
  { _id: false }
);

// One row per flashcard review: history for stats/retention, the daily
// new-card limit, undo, and (later) optimising FSRS parameters.
const reviewLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    cardId: { type: Schema.Types.ObjectId, ref: "Card", required: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true },
    grade: { type: String, enum: GRADES, required: true },
    stateBefore: { type: Number, required: true },
    fsrsBefore: { type: fsrsSnapshotSchema, required: true },
    statusBefore: { type: String, required: true },
    // After the review.
    due: { type: Date, required: true },
    stability: { type: Number, required: true },
    difficulty: { type: Number, required: true },
    scheduledDays: { type: Number, required: true },
    reviewedAt: { type: Date, required: true },
  },
  { timestamps: false }
);

reviewLogSchema.index({ userId: 1, reviewedAt: -1 });
reviewLogSchema.index({ cardId: 1, reviewedAt: -1 });

export type IReviewLog = InferSchemaType<typeof reviewLogSchema>;

export const ReviewLog: Model<IReviewLog> =
  (models.ReviewLog as Model<IReviewLog>) || model<IReviewLog>("ReviewLog", reviewLogSchema);
