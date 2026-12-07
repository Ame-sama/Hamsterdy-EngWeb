import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ATTEMPT_STATUSES = ["IN_PROGRESS", "SUBMITTED"] as const;

const answerSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    chosenIndex: { type: Number, required: true, min: 0, max: 3 },
  },
  { _id: false }
);

const attemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true },
    startedAt: { type: Date, required: true, default: () => new Date() },
    deadline: { type: Date, required: true },
    status: { type: String, enum: ATTEMPT_STATUSES, default: "IN_PROGRESS" },
    answers: { type: [answerSchema], default: [] },
  },
  { timestamps: true }
);

attemptSchema.index({ userId: 1, examId: 1, status: 1 });
// At most one in-progress attempt per user and exam (concurrent starts can't duplicate).
attemptSchema.index(
  { userId: 1, examId: 1 },
  { unique: true, partialFilterExpression: { status: "IN_PROGRESS" }, name: "one_in_progress_per_exam" }
);

export type IAttempt = InferSchemaType<typeof attemptSchema>;

export const Attempt: Model<IAttempt> =
  (models.Attempt as Model<IAttempt>) || model<IAttempt>("Attempt", attemptSchema);
