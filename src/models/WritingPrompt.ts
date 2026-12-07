import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LEVELS } from "@/lib/validation/profile";

export const WRITING_KINDS = ["EMAIL", "ESSAY", "DESCRIPTION"] as const;

// A writing task graded by AI against a fixed rubric
// (Task, Coherence, Vocabulary, Grammar) plus optional extra guidance.
const writingPromptSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    level: { type: String, enum: LEVELS, required: true },
    kind: { type: String, enum: WRITING_KINDS, required: true },
    prompt: { type: String, required: true }, // markdown
    minWords: { type: Number, required: true, min: 10, max: 2000 },
    maxWords: { type: Number, required: true, min: 10, max: 3000 },
    sampleAnswer: { type: String },
    // Extra grading notes for the AI (e.g. "must include a greeting").
    rubric: { type: String },
  },
  { timestamps: true }
);

writingPromptSchema.index({ level: 1, kind: 1 });

export type IWritingPrompt = InferSchemaType<typeof writingPromptSchema>;

export const WritingPrompt: Model<IWritingPrompt> =
  (models.WritingPrompt as Model<IWritingPrompt>) || model<IWritingPrompt>("WritingPrompt", writingPromptSchema);
