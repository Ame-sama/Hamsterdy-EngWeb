import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LEVELS } from "@/lib/validation/profile";

export const BUNDLE_TYPES = ["IELTS", "QUIZ"] as const;

/**
 * Full 4-skill test: Listening and Reading parts point at multiple-choice
 * Exams (timed by their durationMin), Writing at a WritingPrompt and Speaking
 * at a SpeakingTopic, each with its own duration. A separate collection keeps
 * Exam unchanged and lets one exam be reused in several bundles.
 */
const bundleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: BUNDLE_TYPES, required: true },
    level: { type: String, enum: LEVELS },
    listeningExamId: { type: Schema.Types.ObjectId, ref: "Exam", required: true },
    readingExamId: { type: Schema.Types.ObjectId, ref: "Exam", required: true },
    writingPromptId: { type: Schema.Types.ObjectId, ref: "WritingPrompt", required: true },
    writingMin: { type: Number, required: true, min: 5, max: 120 },
    speakingTopicId: { type: Schema.Types.ObjectId, ref: "SpeakingTopic", required: true },
    speakingMin: { type: Number, required: true, min: 2, max: 30 },
  },
  { timestamps: true }
);

export type IExamBundle = InferSchemaType<typeof bundleSchema>;

export const ExamBundle: Model<IExamBundle> =
  (models.ExamBundle as Model<IExamBundle>) || model<IExamBundle>("ExamBundle", bundleSchema);
