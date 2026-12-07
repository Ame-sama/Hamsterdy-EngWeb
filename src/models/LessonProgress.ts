import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// A lesson counts as "đã học" for skill progress once the learner has opened it.
// activeDate/activePings tally today's study heartbeats on the lesson;
// countedDate is the last (VN) day it counted towards the goals.
const lessonProgressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    lastViewedAt: { type: Date, required: true },
    activeDate: { type: String },
    activePings: { type: Number, default: 0 },
    countedDate: { type: String },
  },
  { timestamps: true }
);

lessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export type ILessonProgress = InferSchemaType<typeof lessonProgressSchema>;

export const LessonProgress: Model<ILessonProgress> =
  (models.LessonProgress as Model<ILessonProgress>) ||
  model<ILessonProgress>("LessonProgress", lessonProgressSchema);
