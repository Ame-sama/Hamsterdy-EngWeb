import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LEVELS } from "@/lib/validation/profile";

export const EXAM_TYPES = ["IELTS", "TOEIC", "QUIZ"] as const;
export const EXAM_SKILLS = ["LISTENING", "READING", "GRAMMAR"] as const;

// Exams are multiple-choice, so they cover the receptive skills (+ grammar).
// Writing and speaking tasks live in WritingPrompt / SpeakingTopic and are
// combined with exams in an ExamBundle for the full 4-skill test.

// Questions keep their _id so attempts can reference them.
const questionSchema = new Schema({
  order: { type: Number, required: true },
  content: { type: String, required: true },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: (v: string[]) => v.length === 4,
      message: "A question must have exactly 4 options",
    },
  },
  correctIndex: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String },
  audioUrl: { type: String },
});

const examSchema = new Schema(
  {
    lessonId: { type: Schema.Types.ObjectId, ref: "Lesson", index: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: EXAM_TYPES, required: true },
    skill: { type: String, enum: EXAM_SKILLS, required: true },
    // Optional CEFR level for filtering under Kỹ năng; unset = all levels.
    level: { type: String, enum: LEVELS },
    durationMin: { type: Number, required: true, min: 1 },
    questions: { type: [questionSchema], default: [] },
  },
  { timestamps: true }
);

export type IExam = InferSchemaType<typeof examSchema>;

export const Exam: Model<IExam> =
  (models.Exam as Model<IExam>) || model<IExam>("Exam", examSchema);
