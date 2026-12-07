import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const RESULT_KINDS = ["EXAM", "SPEAKING", "WRITING"] as const;

const resultSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: RESULT_KINDS, required: true },
    // Exam, speaking topic or writing prompt id, depending on kind.
    refId: { type: Schema.Types.ObjectId, required: true },
    // The graded attempt (EXAM results); one result per attempt.
    attemptId: { type: Schema.Types.ObjectId, ref: "Attempt" },
    score: { type: Number, required: true },
    bandScore: { type: Number },
    feedback: { type: Schema.Types.Mixed },
    answers: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

resultSchema.index({ userId: 1, createdAt: -1 });
resultSchema.index(
  { attemptId: 1 },
  { unique: true, partialFilterExpression: { attemptId: { $exists: true } } }
);

export type IResult = InferSchemaType<typeof resultSchema>;

export const Result: Model<IResult> =
  (models.Result as Model<IResult>) || model<IResult>("Result", resultSchema);
