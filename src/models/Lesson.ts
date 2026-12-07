import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LESSON_SKILLS, SECTIONS } from "@/lib/taxonomy";
import { LEVELS } from "@/lib/validation/profile";

export const LESSON_TYPES = ["VIDEO", "STORY", "READING", "GRAMMAR"] as const;
export const MEDIA_KINDS = ["FILE", "YOUTUBE"] as const;
export const MAX_CUES = 2000;

const cueSchema = new Schema(
  {
    startMs: { type: Number, required: true, min: 0 },
    endMs: { type: Number, required: true, min: 0 },
    en: { type: String, required: true },
    vi: { type: String },
  },
  { _id: false }
);

const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    key: { type: String },
    kind: { type: String, enum: MEDIA_KINDS, required: true },
  },
  { _id: false }
);

const lessonSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true, default: 0 },
    lessonType: { type: String, enum: LESSON_TYPES, required: true },
    // Where the lesson is listed (Giải trí / Kỹ năng) and which skill it trains;
    // defaults come from lessonType (see src/lib/taxonomy.ts).
    section: { type: String, enum: SECTIONS },
    skill: { type: String, enum: LESSON_SKILLS },
    // Denormalised from the course for fast filtering; admins may override.
    level: { type: String, enum: LEVELS },
    content: { type: String }, // markdown
    media: { type: mediaSchema },
    // Subtitles are always read with the lesson, so they are embedded.
    cues: {
      type: [cueSchema],
      default: [],
      validate: {
        validator: (v: unknown[]) => v.length <= MAX_CUES,
        message: `A lesson can have at most ${MAX_CUES} cues`,
      },
    },
  },
  { timestamps: true }
);

lessonSchema.index({ courseId: 1, order: 1 });
lessonSchema.index({ section: 1, level: 1, skill: 1, order: 1 });

export type ILesson = InferSchemaType<typeof lessonSchema>;

export const Lesson: Model<ILesson> =
  (models.Lesson as Model<ILesson>) || model<ILesson>("Lesson", lessonSchema);
